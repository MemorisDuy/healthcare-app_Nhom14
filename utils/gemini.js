const { GoogleGenerativeAI } = require('@google/generative-ai');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/gemini.log' }),
    new winston.transports.Console(),
  ],
});

// Initialize Gemini
const apiKey = process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('[GEMINI] No API key! Set GOOGLE_AI_API_KEY or GEMINI_API_KEY');
  logger.error('No API key!');
}
const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ 
  model: 'gemini-2.5-flash',
  generationConfig: {
    temperature: 0.5, // Balance between creativity and accuracy
    topP: 0.85,
    maxOutputTokens: 1500, // Allow longer output for details
  }
});

// Cache to store results (avoid repeated API calls)
const drugCache = {};
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Search drug information from Gemini - FULL DETAILS
 */
async function searchDrugFromGemini(drugName) {
  try {
    const cacheKey = drugName.toLowerCase().trim();
    console.log('[GEMINI] Searching for:', drugName);
    
    // Check cache first
    if (drugCache[cacheKey]) {
      const cached = drugCache[cacheKey];
      if (Date.now() - cached.timestamp < CACHE_TTL) {
        console.log('[CACHE HIT] Fast return for:', drugName);
        logger.info(`Cache hit for: ${drugName}`);
        return cached.data;
      } else {
        delete drugCache[cacheKey];
      }
    }

    console.log(`[GEMINI] API call for: ${drugName}`);
    logger.info(`Calling Gemini API for: ${drugName}`);

    // SIMPLIFIED PROMPT - optimized for speed
    const detailedPrompt = `Drug information: ${drugName}

Return JSON (NO markdown, NO markdown code blocks):
{
  "name": "${drugName}",
  "description": "Brief description: main effects, uses",
  "dosage": "Dosage",
  "administration": "How to use",
  "uses": "Main uses",
  "indications": "What diseases it treats",
  "side_effects": "Side effects",
  "contraindications": "Who should not use",
  "interactions": "Interactions with other drugs",
  "category": "Drug category"
}`;

    console.log('[GEMINI] Sending request...');
    
    // Timeout 15 seconds (reduced from 25)
    const timeoutPromise = new Promise((_resolve, reject) => 
      setTimeout(() => reject(new Error('Gemini timeout')), 15000)
    );
    
    let result;
    try {
      result = await Promise.race([
        model.generateContent(detailedPrompt),
        timeoutPromise
      ]);
    } catch (timeoutErr) {
      console.warn('Gemini timeout - fallback structure');
      return createFallbackData(drugName);
    }
    
    console.log('[GEMINI] Got response');
    let response = await result.response;
    let text = '';
    
    // Get text from response
    if (response && response.text && typeof response.text === 'function') {
      try {
        text = response.text();
      } catch (e) {
        console.warn('response.text() failed:', e.message);
      }
    }
    
    if (!text && response && response.text && typeof response.text === 'string') {
      text = response.text;
    }
    
    if (!text && response?.candidates?.[0]?.content?.parts?.[0]?.text) {
      text = response.candidates[0].content.parts[0].text;
    }

    console.log(`Response length: ${text.length} chars`);

    // Parse JSON from response
    let drugData = createFallbackData(drugName);
    
    try {
      // Find JSON block in text
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed && parsed.name) {
          drugData = { ...parsed };
          drugData.name = drugData.name || drugName;
          drugData.source = 'gemini_ai';
          console.log('[GEMINI] Successfully parsed detailed JSON');
        } else {
          throw new Error('JSON missing name field');
        }
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.warn('Parse error:', parseError.message);
      console.warn('First 300 chars:', text.substring(0, 300));
      
      // Retry with simpler prompt
      console.log('[GEMINI] Retrying with simpler prompt...');
      return await retryWithSimplePrompt(drugName);
    }

    // Cache result
    drugCache[cacheKey] = {
      data: drugData,
      timestamp: Date.now()
    };
    
    console.log('[GEMINI] Cached:', drugName);
    return drugData;
    
  } catch (error) {
    console.error('[GEMINI] Error:', error.message);
    logger.error(`Gemini error: ${error.message}`);
    
    // Retry if 503 error
    if (error.message.includes('503') || error.message.includes('overloaded')) {
      console.log('[GEMINI] API overloaded, waiting 3 seconds...');
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      try {
        return await retryWithSimplePrompt(drugName);
      } catch (retryError) {
        console.error('[GEMINI] Retry failed:', retryError.message);
        return createFallbackData(drugName);
      }
    }
    
    return createFallbackData(drugName);
  }
}

/**
 * Retry with simpler prompt
 */
async function retryWithSimplePrompt(drugName) {
  console.log('[GEMINI] Retry with SIMPLE prompt');
  
  const simplePrompt = `What is the drug "${drugName}"? Return this JSON (ONLY JSON):
{
  "name": "${drugName}",
  "description": "Brief description of main effects (50-100 chars)",
  "dosage": "Common dosage",
  "uses": "Main uses",
  "side_effects": "Common side effects",
  "category": "Drug category"
}`;

  const timeoutPromise = new Promise((_resolve, reject) => 
    setTimeout(() => reject(new Error('Gemini timeout')), 15000)
  );
  
  try {
    const retryResult = await Promise.race([
      model.generateContent(simplePrompt),
      timeoutPromise
    ]);
    
    const retryResponse = await retryResult.response;
    let retryText = '';
    
    if (retryResponse.text && typeof retryResponse.text === 'function') {
      retryText = retryResponse.text();
    } else if (retryResponse?.candidates?.[0]?.content?.parts?.[0]?.text) {
      retryText = retryResponse.candidates[0].content.parts[0].text;
    }
    
    let retryData = createFallbackData(drugName);
    
    try {
      const jsonMatch = retryText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        retryData = { ...parsed };
        retryData.name = retryData.name || drugName;
        retryData.source = 'gemini_retry';
      }
    } catch (parseErr) {
      console.warn('Retry parse failed');
    }
    
    console.log('[GEMINI] Retry successful');
    return retryData;
  } catch (retryError) {
    console.error('Retry error:', retryError.message);
    return createFallbackData(drugName);
  }
}

/**
 * Create structured fallback data
 */
function createFallbackData(drugName) {
  return {
    name: drugName,
    description: `Drug ${drugName} - Please try again for detailed information or contact doctor.`,
    active_ingredient: 'Information not available',
    dosage: 'Follow doctor instructions',
    administration: 'See doctor instructions',
    timing: 'See doctor instructions',
    uses: 'See doctor instructions',
    indications: 'See doctor instructions',
    mechanism: 'Information not available',
    side_effects: 'Information not available',
    serious_side_effects: 'Consult doctor',
    contraindications: 'Consult doctor before use',
    interactions: 'See doctor instructions',
    alcohol_interaction: 'See doctor instructions',
    storage: 'Store at room temperature',
    category: 'Unknown',
    source: 'gemini_fallback',
    manufacturer: 'N/A'
  };
}

/**
 * Check drug interaction using Gemini
 */
async function checkInteractionFromGemini(drug1, drug2) {
  try {
    console.log(`Checking interaction: ${drug1} + ${drug2}`);
    logger.info(`Checking interaction: ${drug1} + ${drug2}`);

    const prompt = `You are a pharmaceutical expert. Check if there is a negative interaction between these two drugs:
- Drug 1: ${drug1}
- Drug 2: ${drug2}

Answer ACCURATELY in this JSON format (no markdown):
{
  "interaction": true,
  "severity": "high",
  "description": "Detailed interaction description"
}

If no dangerous interaction, set interaction = false.`;

    const timeoutPromise = new Promise((_resolve, reject) => 
      setTimeout(() => reject(new Error('Gemini timeout')), 15000)
    );

    const result = await Promise.race([
      model.generateContent(prompt),
      timeoutPromise
    ]);

    const response = await result.response;
    let text = response.text ? response.text() : '';

    // Parse JSON from response
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return parsed;
      }
    } catch (e) {
      console.warn('Parse error:', e.message);
    }

    // Default: no interaction
    return {
      interaction: false,
      severity: 'none',
      description: 'Information not available'
    };
  } catch (error) {
    console.error('Error checking interaction:', error.message);
    return {
      interaction: false,
      severity: 'unknown',
      description: 'Cannot check - please consult doctor'
    };
  }
}

/**
 * Search related diseases from Gemini
 */
async function searchDiseasesForDrug(drugName) {
  try {
    console.log(`Searching diseases for: ${drugName}`);

    const prompt = `What diseases is the drug "${drugName}" used to treat? List diseases as JSON array.

Answer in this format (JSON only):
{
  "diseases": ["disease 1", "disease 2", "disease 3"],
  "primary_uses": "Main effects 1-2 sentences"
}`;

    const timeoutPromise = new Promise((_resolve, reject) => 
      setTimeout(() => reject(new Error('Gemini timeout')), 10000)
    );

    const result = await Promise.race([
      model.generateContent(prompt),
      timeoutPromise
    ]);

    const response = await result.response;
    let text = response.text ? response.text() : '';

    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      console.warn('Parse error:', e.message);
    }

    return { diseases: [], primary_uses: 'Information not available' };
  } catch (error) {
    console.error('Error searching diseases:', error.message);
    return { diseases: [], primary_uses: 'Error' };
  }
}

module.exports = {
  searchDrugFromGemini,
  checkInteractionFromGemini,
  searchDiseasesForDrug,
};

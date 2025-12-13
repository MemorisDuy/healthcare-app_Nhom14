const axios = require('axios');
// eslint-disable-next-line no-unused-vars
const cheerio = require('cheerio');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/google-search.log' }),
    new winston.transports.Console(),
  ],
});

/**
 * Search drug information from Web Scraping - Priority Wikipedia
 * Automatically load from web when not in database
 */
// eslint-disable-next-line no-unused-vars
async function searchDrugFromGoogle(drugName) {
  try {
    console.log(`[WEB SCRAPING] Searching for: ${drugName}`);
    logger.info(`Searching web for: ${drugName}`);

    // Option 1: Try Wikipedia (universal, easy to scrape) - Highest priority
    console.log(`[WIKIPEDIA] Checking Wikipedia for: ${drugName}`);
    const wikipediaData = await searchWikipedia(drugName);
    if (wikipediaData && wikipediaData.description && wikipediaData.description.length > 100) {
      console.log(`[WIKIPEDIA] Found detailed info (${wikipediaData.description.length} chars)`);
      return wikipediaData;
    }

    // Option 2: Try MedlinePlus (trusted medical source)
    console.log(`[MEDLINEPLUS] Checking MedlinePlus for: ${drugName}`);
    const medlinePlusData = await searchMedlinePlus(drugName);
    if (medlinePlusData && medlinePlusData.name && medlinePlusData.description && medlinePlusData.description.length > 50) {
      console.log(`[MEDLINEPLUS] Found detailed info`);
      return medlinePlusData;
    }

    // Option 3: Try DuckDuckGo (no API needed, general search)
    console.log(`[DUCKDUCKGO] Checking DuckDuckGo for: ${drugName}`);
    const duckduckgoData = await searchDuckDuckGo(drugName);
    if (duckduckgoData && duckduckgoData.description && duckduckgoData.description.length > 100) {
      console.log(`[DUCKDUCKGO] Found info`);
      return duckduckgoData;
    }

    // Option 4: Google Scholar / PubMed (medical papers)
    console.log(`[PUBMED] Checking PubMed for: ${drugName}`);
    const pubmedData = await searchPubMed(drugName);
    if (pubmedData && pubmedData.name && pubmedData.description && pubmedData.description.length > 50) {
      console.log(`[PUBMED] Found research data`);
      return pubmedData;
    }

    console.log(`[WEB SCRAPING] No detailed data found from any source`);
    return null;
  } catch (error) {
    console.error('[WEB SCRAPING] Error:', error.message);
    logger.error(`Web search error: ${error.message}`);
    return null;
  }
}

/**
 * Scrape Wikipedia - Improved to get more detailed information
 * General pharmaceutical information
 */
async function searchWikipedia(drugName) {
  try {
    // Search with different keywords
    const searchTerms = [
      drugName,
      `${drugName} drug`,
      `${drugName} medication`,
      `${drugName} (drug)`
    ];

    let bestResult = null;
    
    for (const searchTerm of searchTerms) {
      try {
        const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchTerm)}&format=json&srlimit=5`;
        
        console.log(`[WIKIPEDIA] Searching for: ${searchTerm}`);
        const response = await axios.get(searchUrl, {
          timeout: 10000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          }
        });

        const results = response.data.query?.search;
        if (!results || results.length === 0) {
          continue;
        }

        // Get most relevant article (usually the first one)
        const firstResult = results[0];
        const title = firstResult.title;
        
        // Skip if title is not related to drug
        const drugFirstWord = drugName.toLowerCase().split(' ')[0];
        if (!title.toLowerCase().includes(drugFirstWord) && !drugFirstWord.includes(title.toLowerCase().split(' ')[0])) {
          continue;
        }

        console.log(`[WIKIPEDIA] Found article: ${title}`);
        
        // Get full text from Wikipedia with longer extract
        const pageUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=extracts&explaintext=true&exintro=true&exsentences=15&format=json`;
        const pageResponse = await axios.get(pageUrl, {
          timeout: 10000
        });

        const pages = pageResponse.data.query.pages;
        const pageId = Object.keys(pages)[0];
        const page = pages[pageId];
        
        if (page && page.extract && page.extract.length > 100) {
          const extract = page.extract;
          
          // Parse extract to get main information
          const lines = extract.split('\n');
          let uses = '';
          let sideEffects = '';
          let dosage = '';
          let mechanism = '';
          
          // Find sections
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i].toLowerCase();
            if (line.includes('medical uses') || line.includes('indication') || line.includes('used to treat')) {
              uses = lines.slice(i, Math.min(i + 3, lines.length)).join(' ').substring(0, 300);
            }
            if (line.includes('side effect') || line.includes('adverse')) {
              sideEffects = lines.slice(i, Math.min(i + 3, lines.length)).join(' ').substring(0, 300);
            }
            if (line.includes('dose') || line.includes('dosage')) {
              dosage = lines.slice(i, Math.min(i + 2, lines.length)).join(' ').substring(0, 200);
            }
            if (line.includes('mechanism') || line.includes('mode of action')) {
              mechanism = lines.slice(i, Math.min(i + 3, lines.length)).join(' ').substring(0, 300);
            }
          }

          const result = {
            name: title,
            description: extract.substring(0, 1000), // Tăng lên 1000 ký tự
            uses: uses || extract.substring(0, 300),
            indications: uses || extract.substring(0, 300),
            side_effects: sideEffects || 'See Wikipedia for details',
            dosage: dosage || 'Consult healthcare provider',
            mechanism: mechanism || '',
            category: 'Pharmaceutical',
            source: 'wikipedia',
            source_url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
            brandName: title,
            genericName: drugName,
            active_ingredient: drugName
          };

          // Check quality
          if (extract.length > 100) {
            bestResult = result;
            console.log(`[WIKIPEDIA] Found good quality article: ${title} (${extract.length} chars)`);
            break; // Found good result, stop
          }
        }
      } catch (searchError) {
        console.warn(`[WIKIPEDIA] Error searching "${searchTerm}": ${searchError.message}`);
        continue;
      }
    }

    return bestResult;
  } catch (error) {
    console.warn(`[WIKIPEDIA] Overall error: ${error.message}`);
    return null;
  }
}
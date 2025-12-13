const axios = require('axios');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/openfda.log' }),
    new winston.transports.Console(),
  ],
});

const OpenFdaBaseUrl = 'https://api.fda.gov/drug/label.json';

/**
 * Search drug information from OpenFDA API
 * @param {string} drugName - Drug name to search
 * @returns {Promise<Object>} - Drug information or null
 */
async function searchDrugFromOpenFDA(drugName) {
  try {
    console.log(`[OpenFDA] Searching for: ${drugName}`);
    logger.info(`Searching in OpenFDA: ${drugName}`);

    // Query from OpenFDA
    const query = encodeURIComponent(`"${drugName}"`);
    const url = `${OpenFdaBaseUrl}?search=substance_name:${query}&limit=1`;

    const response = await axios.get(url, {
      timeout: 8000, // 8 seconds timeout
    });

    if (response.data && response.data.results && response.data.results.length > 0) {
      const drugData = response.data.results[0];
      console.log('[OpenFDA] Found:', drugName);
      logger.info(`Found in OpenFDA: ${drugName}`);

      // Parse data from OpenFDA
      const parsed = {
        name: drugName,
        description: extractDescription(drugData),
        active_ingredient: extractActiveIngredient(drugData),
        indications: extractIndications(drugData),
        uses: extractIndications(drugData),
        side_effects: extractSideEffects(drugData),
        serious_side_effects: extractSideEffects(drugData),
        contraindications: extractContraindications(drugData),
        dosage: extractDosage(drugData),
        administration: extractDosage(drugData),
        storage: extractStorage(drugData),
        precautions: extractContraindications(drugData),
        interactions: 'See detailed doctor instructions',
        category: 'From FDA',
        source: 'openfda',
        brandName: drugName,
        genericName: extractActiveIngredient(drugData),
        manufacturer: 'FDA Approved',
      };

      return parsed;
    } else {
      console.warn('[OpenFDA] No results found for:', drugName);
      return null;
    }
  } catch (error) {
    console.warn('[OpenFDA] Error:', error.message);
    logger.warn(`OpenFDA search failed: ${error.message}`);
    return null;
  }
}

/**
 * Helper functions to parse data from OpenFDA
 */
function extractDescription(data) {
  // Try to get purpose, indications, or description
  if (data.purpose && data.purpose.length > 0) {
    return data.purpose[0];
  }
  if (data.indications_and_usage && data.indications_and_usage.length > 0) {
    return data.indications_and_usage[0].substring(0, 300);
  }
  if (data.description && data.description.length > 0) {
    return data.description[0];
  }
  return 'Drug approved by FDA';
}

function extractActiveIngredient(data) {
  if (data.active_ingredient && data.active_ingredient.length > 0) {
    return data.active_ingredient
      .map(ing => {
        const name = ing.name || '';
        const strength = ing.strength || '';
        return `${name} ${strength}`.trim();
      })
      .filter(s => s.length > 0)
      .join(', ') || 'Detailed information available';
  }
  return 'See doctor instructions';
}

function extractIndications(data) {
  // Get indications from multiple fields
  if (data.indications_and_usage && data.indications_and_usage.length > 0) {
    return data.indications_and_usage[0].substring(0, 300);
  }
  if (data.purpose && data.purpose.length > 0) {
    return data.purpose[0].substring(0, 300);
  }
  if (data.clinical_pharmacology && data.clinical_pharmacology.length > 0) {
    return data.clinical_pharmacology[0].substring(0, 300);
  }
  return 'See detailed doctor instructions';
}

function extractSideEffects(data) {
  if (data.adverse_reactions && data.adverse_reactions.length > 0) {
    return data.adverse_reactions[0].substring(0, 300);
  }
  if (data.warnings && data.warnings.length > 0) {
    return data.warnings[0].substring(0, 300);
  }
  if (data.precautions && data.precautions.length > 0) {
    return data.precautions[0].substring(0, 300);
  }
  return 'Rare, monitor for unusual symptoms';
}

function extractContraindications(data) {
  if (data.contraindications && data.contraindications.length > 0) {
    return data.contraindications[0].substring(0, 300);
  }
  if (data.warnings && data.warnings.length > 0) {
    return data.warnings[0].substring(0, 300);
  }
  return 'Consult doctor before use';
}

function extractDosage(data) {
  if (data.dosage_and_administration && data.dosage_and_administration.length > 0) {
    return data.dosage_and_administration[0].substring(0, 250);
  }
  if (data.dosing_and_administration && data.dosing_and_administration.length > 0) {
    return data.dosing_and_administration[0].substring(0, 250);
  }
  return 'Follow doctor instructions';
}

function extractStorage(data) {
  if (data.storage_and_handling && data.storage_and_handling.length > 0) {
    return data.storage_and_handling[0].substring(0, 200);
  }
  return 'Store at room temperature, avoid moisture and direct sunlight';
}

module.exports = {
  searchDrugFromOpenFDA,
};

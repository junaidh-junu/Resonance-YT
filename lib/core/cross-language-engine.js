/**
 * Cross-Language Discovery Engine
 * Implements algorithms for introducing users to music in different languages
 */

import { getRelatedLanguages, calculateLanguageDiversity } from '../utils/language-detector.js';
import { getRecommendationHistory } from '../utils/storage-helper.js';
import { getUserPreferences } from './preference-manager.js';

/**
 * Analyze user's language listening patterns
 * @returns {Promise<Object>} Language pattern analysis
 */
export async function analyzeLanguagePatterns() {
  const history = await getRecommendationHistory();
  const preferences = await getUserPreferences();

  const languageCounts = {};
  let totalTracks = 0;

  // Count languages from history
  history.forEach(entry => {
    if (entry.language) {
      languageCounts[entry.language] = (languageCounts[entry.language] || 0) + 1;
      totalTracks++;
    }
  });

  // Get primary language (most listened)
  const primaryLanguage = Object.keys(languageCounts).reduce((a, b) => 
    languageCounts[a] > languageCounts[b] ? a : b, 
    preferences.languages.primary[0] || 'en'
  );

  // Calculate language distribution
  const distribution = {};
  Object.entries(languageCounts).forEach(([lang, count]) => {
    distribution[lang] = totalTracks > 0 ? count / totalTracks : 0;
  });

  return {
    primaryLanguage,
    distribution,
    totalTracks,
    languages: Object.keys(languageCounts)
  };
}

/**
 * Get next language to introduce
 * @param {string} currentLanguage - Current track language
 * @returns {Promise<string|null>} Next language code to introduce, or null
 */
export async function getNextLanguageToIntroduce(currentLanguage) {
  const patterns = await analyzeLanguagePatterns();
  const preferences = await getUserPreferences();

  // Get related languages to current
  const relatedLanguages = getRelatedLanguages(currentLanguage);

  // Filter to enabled languages
  const enabledRelated = relatedLanguages.filter(lang => 
    preferences.languages.enabled.includes(lang)
  );

  // If user hasn't explored related languages, suggest one
  if (enabledRelated.length > 0) {
    for (const lang of enabledRelated) {
      if (!patterns.languages.includes(lang) || patterns.distribution[lang] < 0.05) {
        return lang; // New or rarely explored language
      }
    }
  }

  // If all related languages explored, suggest a new language group
  const allEnabled = preferences.languages.enabled;
  for (const lang of allEnabled) {
    if (lang !== currentLanguage && 
        !patterns.languages.includes(lang) && 
        patterns.distribution[lang] === undefined) {
      return lang; // Completely new language
    }
  }

  return null; // No new language to introduce
}

/**
 * Calculate language introduction score
 * @param {string} candidateLanguage - Candidate track language
 * @param {string} currentLanguage - Current track language
 * @param {Object} userPatterns - User's language patterns
 * @returns {number} Introduction score (0-1)
 */
export async function calculateLanguageIntroductionScore(
  candidateLanguage,
  currentLanguage,
  userPatterns
) {
  const preferences = await getUserPreferences();
  const diversityWeight = preferences.languages.diversityWeight || 0.1;

  // Base diversity score
  const diversityScore = calculateLanguageDiversity(
    currentLanguage,
    candidateLanguage,
    userPatterns.languages
  );

  // Boost score if this is a new language for the user
  let noveltyBonus = 0;
  if (!userPatterns.languages.includes(candidateLanguage)) {
    noveltyBonus = 0.3; // Significant bonus for new language
  } else if (userPatterns.distribution[candidateLanguage] < 0.1) {
    noveltyBonus = 0.15; // Moderate bonus for rarely explored language
  }

  return Math.min(1.0, diversityScore + noveltyBonus) * diversityWeight;
}

/**
 * Get cultural bridge languages
 * Languages that can help transition between language groups
 * @param {string} fromLanguage - Source language
 * @param {string} toLanguage - Target language
 * @returns {Array<string>} Array of bridge language codes
 */
export function getCulturalBridgeLanguages(fromLanguage, toLanguage) {
  const relatedFrom = getRelatedLanguages(fromLanguage);
  const relatedTo = getRelatedLanguages(toLanguage);

  // Find languages that connect the two groups
  const bridges = relatedFrom.filter(lang => relatedTo.includes(lang));
  return bridges;
}

/**
 * Should introduce new language
 * Determines if it's a good time to introduce a new language
 * @param {Object} userPatterns - User's language patterns
 * @returns {boolean} True if should introduce new language
 */
export async function shouldIntroduceNewLanguage(userPatterns) {
  const preferences = await getUserPreferences();
  
  // Don't introduce if user has disabled language diversity
  if (preferences.languages.diversityWeight === 0) {
    return false;
  }

  // Introduce if user has listened to at least 10 tracks
  if (userPatterns.totalTracks < 10) {
    return false; // Too early
  }

  // Introduce if user has been listening to same language for a while
  const primaryLangDistribution = userPatterns.distribution[userPatterns.primaryLanguage] || 0;
  if (primaryLangDistribution > 0.8) {
    return true; // User is stuck in one language
  }

  return false;
}


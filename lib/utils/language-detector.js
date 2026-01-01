/**
 * Language Detection and Mapping Utilities
 * Handles language detection and cross-language recommendations
 */

/**
 * Language code to name mapping
 */
const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  ru: 'Russian',
  ja: 'Japanese',
  ko: 'Korean',
  zh: 'Chinese',
  ta: 'Tamil',
  te: 'Telugu',
  kn: 'Kannada',
  ml: 'Malayalam',
  pa: 'Punjabi',
  ur: 'Urdu',
  bn: 'Bengali',
  gu: 'Gujarati',
  mr: 'Marathi'
};

/**
 * Language similarity groups (related languages)
 */
const LANGUAGE_GROUPS = {
  indo_aryan: ['hi', 'ur', 'bn', 'pa', 'gu', 'mr'],
  dravidian: ['ta', 'te', 'kn', 'ml'],
  romance: ['es', 'pt', 'fr', 'it'],
  germanic: ['en', 'de'],
  slavic: ['ru'],
  east_asian: ['ja', 'ko', 'zh']
};

/**
 * Get language name from code
 * @param {string} code - Language code (e.g., 'en', 'hi')
 * @returns {string} Language name
 */
export function getLanguageName(code) {
  return LANGUAGE_NAMES[code] || code.toUpperCase();
}

/**
 * Detect language from text
 * Simple heuristic-based detection (can be enhanced with ML)
 * @param {string} text - Text to analyze
 * @returns {string} Detected language code
 */
export function detectLanguage(text) {
  if (!text || typeof text !== 'string') {
    return 'en'; // Default to English
  }

  // Common language patterns
  const patterns = {
    hi: /[\u0900-\u097F]/,
    ur: /[\u0600-\u06FF]/,
    ta: /[\u0B80-\u0BFF]/,
    te: /[\u0C00-\u0C7F]/,
    kn: /[\u0C80-\u0CFF]/,
    ml: /[\u0D00-\u0D7F]/,
    pa: /[\u0A00-\u0A7F]/,
    bn: /[\u0980-\u09FF]/,
    gu: /[\u0A80-\u0AFF]/,
    mr: /[\u0900-\u097F]/,
    ja: /[\u3040-\u309F\u30A0-\u30FF]/,
    ko: /[\uAC00-\uD7AF]/,
    zh: /[\u4E00-\u9FFF]/,
    ar: /[\u0600-\u06FF]/,
    ru: /[\u0400-\u04FF]/
  };

  for (const [lang, pattern] of Object.entries(patterns)) {
    if (pattern.test(text)) {
      return lang;
    }
  }

  // Default to English if no pattern matches
  return 'en';
}

/**
 * Get related languages for a given language
 * @param {string} languageCode - Language code
 * @returns {Array<string>} Array of related language codes
 */
export function getRelatedLanguages(languageCode) {
  for (const [group, languages] of Object.entries(LANGUAGE_GROUPS)) {
    if (languages.includes(languageCode)) {
      return languages.filter(lang => lang !== languageCode);
    }
  }
  return [];
}

/**
 * Check if two languages are related
 * @param {string} lang1 - First language code
 * @param {string} lang2 - Second language code
 * @returns {boolean} True if languages are related
 */
export function areLanguagesRelated(lang1, lang2) {
  if (lang1 === lang2) return true;

  for (const languages of Object.values(LANGUAGE_GROUPS)) {
    if (languages.includes(lang1) && languages.includes(lang2)) {
      return true;
    }
  }
  return false;
}

/**
 * Calculate language diversity score
 * @param {string} currentLanguage - Current track language
 * @param {string} candidateLanguage - Candidate track language
 * @param {Array<string>} userLanguages - User's preferred languages
 * @returns {number} Diversity score (0-1)
 */
export function calculateLanguageDiversity(currentLanguage, candidateLanguage, userLanguages = []) {
  // Same language: no diversity bonus
  if (currentLanguage === candidateLanguage) {
    return 0;
  }

  // Related languages: small diversity bonus
  if (areLanguagesRelated(currentLanguage, candidateLanguage)) {
    return 0.3;
  }

  // Different language group: medium diversity bonus
  if (!userLanguages.includes(candidateLanguage)) {
    return 0.6; // New language discovery
  }

  // Different language but user has listened to it: small bonus
  return 0.2;
}

/**
 * Get all supported language codes
 * @returns {Array<string>} Array of language codes
 */
export function getSupportedLanguages() {
  return Object.keys(LANGUAGE_NAMES);
}


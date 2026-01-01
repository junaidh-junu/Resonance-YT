/**
 * Mood Analysis Utilities
 * Extracts and matches moods from track metadata
 */

/**
 * Common mood categories
 */
const MOOD_CATEGORIES = {
  energetic: ['energetic', 'upbeat', 'fast', 'high-energy', 'dance', 'party'],
  calm: ['calm', 'peaceful', 'relaxing', 'soothing', 'meditative', 'ambient'],
  romantic: ['romantic', 'love', 'intimate', 'passionate', 'sensual'],
  melancholic: ['melancholic', 'sad', 'emotional', 'nostalgic', 'bittersweet'],
  happy: ['happy', 'joyful', 'cheerful', 'uplifting', 'positive'],
  aggressive: ['aggressive', 'intense', 'powerful', 'heavy', 'angry'],
  mysterious: ['mysterious', 'dark', 'mystical', 'eerie', 'haunting'],
  playful: ['playful', 'fun', 'lighthearted', 'quirky', 'whimsical']
};

/**
 * Extract moods from text
 * @param {string} text - Text to analyze (description, tags, etc.)
 * @returns {Array<string>} Array of detected moods
 */
export function extractMoods(text) {
  if (!text || typeof text !== 'string') {
    return [];
  }

  const lowerText = text.toLowerCase();
  const detectedMoods = [];

  for (const [mood, keywords] of Object.entries(MOOD_CATEGORIES)) {
    if (keywords.some(keyword => lowerText.includes(keyword))) {
      detectedMoods.push(mood);
    }
  }

  return detectedMoods;
}

/**
 * Extract moods from track metadata
 * @param {Object} trackMetadata - Track metadata object
 * @returns {Array<string>} Array of detected moods
 */
export function extractMoodsFromMetadata(trackMetadata) {
  const {
    description = '',
    tags = [],
    mood = [],
    emotional_tone = ''
  } = trackMetadata;

  const moods = new Set();

  // Add explicitly provided moods
  if (Array.isArray(mood)) {
    mood.forEach(m => moods.add(m.toLowerCase()));
  }

  // Extract from description
  extractMoods(description).forEach(m => moods.add(m));

  // Extract from tags
  tags.forEach(tag => {
    extractMoods(tag).forEach(m => moods.add(m));
  });

  // Extract from emotional tone
  if (emotional_tone) {
    extractMoods(emotional_tone).forEach(m => moods.add(m));
  }

  return Array.from(moods);
}

/**
 * Calculate mood match score between two tracks
 * @param {Array<string>} moods1 - First track moods
 * @param {Array<string>} moods2 - Second track moods
 * @returns {number} Match score (0-1)
 */
export function calculateMoodMatch(moods1, moods2) {
  if (!moods1 || !moods2 || moods1.length === 0 || moods2.length === 0) {
    return 0.5; // Neutral score if no moods detected
  }

  const set1 = new Set(moods1.map(m => m.toLowerCase()));
  const set2 = new Set(moods2.map(m => m.toLowerCase()));

  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  if (union.size === 0) return 0.5;

  // Jaccard similarity for mood matching
  return intersection.size / union.size;
}

/**
 * Get primary mood from array of moods
 * @param {Array<string>} moods - Array of moods
 * @returns {string} Primary mood
 */
export function getPrimaryMood(moods) {
  if (!moods || moods.length === 0) {
    return 'neutral';
  }

  // Return the first mood as primary
  // Can be enhanced with frequency analysis
  return moods[0];
}

/**
 * Check if moods are compatible
 * @param {Array<string>} moods1 - First track moods
 * @param {Array<string>} moods2 - Second track moods
 * @param {number} threshold - Minimum match threshold (0-1)
 * @returns {boolean} True if moods are compatible
 */
export function areMoodsCompatible(moods1, moods2, threshold = 0.3) {
  return calculateMoodMatch(moods1, moods2) >= threshold;
}


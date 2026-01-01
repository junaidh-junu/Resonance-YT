/**
 * Similarity Calculation Utilities
 * Provides functions for calculating similarity between tracks
 */

import { calculateSimilarity as geminiSimilarity } from '../api/gemini-api.js';

/**
 * Calculate cosine similarity between two embeddings
 * @param {Array<number>} embedding1 - First embedding vector
 * @param {Array<number>} embedding2 - Second embedding vector
 * @returns {number} Similarity score (0-1)
 */
export function cosineSimilarity(embedding1, embedding2) {
  if (!embedding1 || !embedding2 || embedding1.length !== embedding2.length) {
    return 0;
  }

  return geminiSimilarity(embedding1, embedding2);
}

/**
 * Calculate tag-based similarity
 * @param {Array<string>} tags1 - First track tags
 * @param {Array<string>} tags2 - Second track tags
 * @returns {number} Similarity score (0-1)
 */
export function tagSimilarity(tags1, tags2) {
  if (!tags1 || !tags2 || tags1.length === 0 || tags2.length === 0) {
    return 0;
  }

  const set1 = new Set(tags1.map(t => t.toLowerCase()));
  const set2 = new Set(tags2.map(t => t.toLowerCase()));

  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  if (union.size === 0) return 0;

  return intersection.size / union.size; // Jaccard similarity
}

/**
 * Calculate artist-based similarity
 * @param {string} artist1 - First track artist
 * @param {string} artist2 - Second track artist
 * @returns {number} Similarity score (0-1)
 */
export function artistSimilarity(artist1, artist2) {
  if (!artist1 || !artist2) return 0;
  if (artist1.toLowerCase() === artist2.toLowerCase()) return 1;

  // Simple string similarity (can be enhanced with Levenshtein distance)
  const words1 = artist1.toLowerCase().split(/\s+/);
  const words2 = artist2.toLowerCase().split(/\s+/);
  
  const commonWords = words1.filter(w => words2.includes(w));
  const totalWords = new Set([...words1, ...words2]).size;

  return totalWords > 0 ? commonWords.length / totalWords : 0;
}

/**
 * Calculate combined similarity score
 * @param {Object} track1 - First track metadata
 * @param {Object} track2 - Second track metadata
 * @param {Object} weights - Weight configuration
 * @returns {Promise<number>} Combined similarity score (0-1)
 */
export async function combinedSimilarity(track1, track2, weights = {}) {
  const {
    embedding = 0.4,
    tags = 0.3,
    artist = 0.3
  } = weights;

  let embeddingSim = 0;
  if (track1.embedding && track2.embedding) {
    embeddingSim = cosineSimilarity(track1.embedding, track2.embedding);
  }

  const tagsSim = tagSimilarity(track1.tags || [], track2.tags || []);
  const artistSim = artistSimilarity(track1.artist || '', track2.artist || '');

  const totalWeight = embedding + tags + artist;
  if (totalWeight === 0) return 0;

  return (
    (embeddingSim * embedding + tagsSim * tags + artistSim * artist) / totalWeight
  );
}


/**
 * Google Gemini API Client
 * Handles embeddings generation and text analysis
 */

import { API_CONFIG } from '../../config/api-config.js';
import { rateLimiter } from '../utils/rate-limiter.js';
import { getStorage, setStorage } from '../utils/storage-helper.js';

const CACHE_DURATION = 86400000; // 24 hours for embeddings
const CACHE_PREFIX = 'gemini_cache_';

/**
 * Get cached embedding
 * @param {string} cacheKey - Cache key
 * @returns {Promise<Array<number>|null>} Cached embedding or null
 */
async function getCachedEmbedding(cacheKey) {
  const cached = await getStorage(CACHE_PREFIX + cacheKey);
  if (!cached) return null;
  
  if (Date.now() - cached.timestamp > CACHE_DURATION) {
    await removeCached(cacheKey);
    return null;
  }
  
  return cached.data;
}

/**
 * Cache embedding
 * @param {string} cacheKey - Cache key
 * @param {Array<number>} embedding - Embedding vector
 */
async function setCachedEmbedding(cacheKey, embedding) {
  await setStorage(CACHE_PREFIX + cacheKey, {
    data: embedding,
    timestamp: Date.now()
  });
}

/**
 * Remove cached embedding
 * @param {string} cacheKey - Cache key
 */
async function removeCached(cacheKey) {
  const { removeStorage } = await import('../utils/storage-helper.js');
  await removeStorage(CACHE_PREFIX + cacheKey);
}

/**
 * Make API request to Gemini API
 * @param {string} endpoint - API endpoint
 * @param {Object} body - Request body
 * @param {number} retries - Number of retries remaining
 * @returns {Promise<Object>} API response
 */
async function makeRequest(endpoint, body, retries = 3) {
  const url = `${API_CONFIG.gemini.baseUrl}${endpoint}?key=${API_CONFIG.gemini.key}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: response.statusText } }));
      
      if (response.status === 429 && retries > 0) {
        // Rate limit - wait and retry
        await new Promise(resolve => setTimeout(resolve, 2000 * (4 - retries)));
        return makeRequest(endpoint, body, retries - 1);
      }
      
      throw new Error(error.error?.message || `API request failed: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    if (retries > 0 && !error.message.includes('quota')) {
      await new Promise(resolve => setTimeout(resolve, 1000 * (4 - retries)));
      return makeRequest(endpoint, body, retries - 1);
    }
    throw error;
  }
}

/**
 * Generate embedding for text content
 * @param {string} text - Text to generate embedding for
 * @returns {Promise<Array<number>>} Embedding vector
 */
export async function generateEmbedding(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('Text must be a non-empty string');
  }

  const cacheKey = `embedding_${hashString(text)}`;
  const cached = await getCachedEmbedding(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('gemini', async () => {
    try {
      const endpoint = `/models/${API_CONFIG.gemini.models.embedding}:embedContent`;
      const response = await makeRequest(endpoint, {
        content: {
          parts: [{ text }]
        }
      });

      if (response.embedding && response.embedding.values) {
        const embedding = response.embedding.values;
        await setCachedEmbedding(cacheKey, embedding);
        return embedding;
      }

      throw new Error('Invalid embedding response');
    } catch (error) {
      console.error('Error generating embedding:', error);
      throw error;
    }
  });
}

/**
 * Generate embedding for track metadata
 * @param {Object} trackMetadata - Track metadata object
 * @returns {Promise<Array<number>>} Embedding vector
 */
export async function generateTrackEmbedding(trackMetadata) {
  const {
    title = '',
    artist = '',
    description = '',
    tags = [],
    genre = ''
  } = trackMetadata;

  // Create a rich text representation of the track
  const text = [
    `Title: ${title}`,
    `Artist: ${artist}`,
    `Genre: ${genre}`,
    `Tags: ${tags.join(', ')}`,
    `Description: ${description.substring(0, 500)}` // Limit description length
  ].filter(Boolean).join('\n');

  return generateEmbedding(text);
}

/**
 * Analyze mood and context from track metadata
 * @param {Object} trackMetadata - Track metadata object
 * @returns {Promise<Object>} Analysis result with mood, language, etc.
 */
export async function analyzeTrack(trackMetadata) {
  const {
    title = '',
    artist = '',
    description = '',
    tags = []
  } = trackMetadata;

  const prompt = `Analyze this music track and provide a JSON response with the following structure:
{
  "mood": ["mood1", "mood2"],
  "language": "language code (e.g., en, hi, es)",
  "genre": "primary genre",
  "energy": "low|medium|high",
  "tempo": "slow|medium|fast",
  "emotional_tone": "description"
}

Track Information:
Title: ${title}
Artist: ${artist}
Description: ${description.substring(0, 300)}
Tags: ${tags.join(', ')}

Provide only valid JSON, no additional text.`;

  return rateLimiter.execute('gemini', async () => {
    try {
      const endpoint = `/models/${API_CONFIG.gemini.models.generation}:generateContent`;
      const response = await makeRequest(endpoint, {
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 500
        }
      });

      if (response.candidates && response.candidates[0]?.content?.parts) {
        const text = response.candidates[0].content.parts[0].text;
        
        // Extract JSON from response (handle markdown code blocks)
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
        
        throw new Error('Invalid analysis response format');
      }

      throw new Error('No analysis result in response');
    } catch (error) {
      console.error('Error analyzing track:', error);
      // Return default analysis on error
      return {
        mood: ['unknown'],
        language: 'en',
        genre: 'unknown',
        energy: 'medium',
        tempo: 'medium',
        emotional_tone: 'neutral'
      };
    }
  });
}

/**
 * Calculate cosine similarity between two embeddings
 * @param {Array<number>} embedding1 - First embedding vector
 * @param {Array<number>} embedding2 - Second embedding vector
 * @returns {number} Similarity score (0-1)
 */
export function calculateSimilarity(embedding1, embedding2) {
  if (!embedding1 || !embedding2 || embedding1.length !== embedding2.length) {
    return 0;
  }

  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;

  for (let i = 0; i < embedding1.length; i++) {
    dotProduct += embedding1[i] * embedding2[i];
    norm1 += embedding1[i] * embedding1[i];
    norm2 += embedding2[i] * embedding2[i];
  }

  const denominator = Math.sqrt(norm1) * Math.sqrt(norm2);
  if (denominator === 0) return 0;

  return dotProduct / denominator;
}

/**
 * Simple string hash for cache keys
 * @param {string} str - String to hash
 * @returns {string} Hash string
 */
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}


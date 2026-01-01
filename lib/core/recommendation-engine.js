/**
 * Recommendation Engine
 * Main logic for generating smart music recommendations
 */

import * as youtubeAPI from '../api/youtube-api.js';
import * as geminiAPI from '../api/gemini-api.js';
import * as lastfmAPI from '../api/lastfm-api.js';
import * as deezerAPI from '../api/deezer-api.js';
import { getBlacklistScore } from './blacklist-manager.js';
import { getUserPreferences } from './preference-manager.js';
import { calculateMoodMatch } from '../utils/mood-analyzer.js';
import { calculateLanguageDiversity, detectLanguage } from '../utils/language-detector.js';
import { cosineSimilarity } from '../utils/similarity-calc.js';
import { analyzeLanguagePatterns, calculateLanguageIntroductionScore } from './cross-language-engine.js';
import { trackRecommendationShown } from './analytics-tracker.js';

/**
 * Enrich track metadata from multiple sources
 * @param {Object} track - Basic track information
 * @returns {Promise<Object>} Enriched track metadata
 */
async function enrichTrackMetadata(track) {
  const { videoId, title, artist } = track;
  const enriched = { ...track };

  try {
    // Get YouTube details
    const youtubeDetails = await youtubeAPI.getVideoDetails(videoId);
    enriched.description = youtubeDetails.description;
    enriched.tags = youtubeDetails.tags;
    enriched.categoryId = youtubeDetails.categoryId;
    enriched.thumbnail = youtubeDetails.thumbnail;
  } catch (error) {
    console.warn('Failed to fetch YouTube details:', error);
  }

  try {
    // Get Last.fm tags and similar tracks
    const [tags, similarTracks] = await Promise.all([
      lastfmAPI.getTrackTags(title, artist),
      lastfmAPI.getSimilarTracks(title, artist, 5)
    ]);
    enriched.lastfmTags = tags.map(t => t.name);
    enriched.similarTracks = similarTracks;
  } catch (error) {
    console.warn('Failed to fetch Last.fm data:', error);
    enriched.lastfmTags = [];
    enriched.similarTracks = [];
  }

  try {
    // Get Deezer artist info
    const deezerArtist = await deezerAPI.searchArtist(artist);
    if (deezerArtist) {
      enriched.deezerArtistId = deezerArtist.id;
      const related = await deezerAPI.getRelatedArtists(deezerArtist.id);
      enriched.relatedArtists = related.map(a => a.name);
    }
  } catch (error) {
    console.warn('Failed to fetch Deezer data:', error);
    enriched.relatedArtists = [];
  }

  // Combine all tags
  enriched.tags = [
    ...(enriched.tags || []),
    ...(enriched.lastfmTags || [])
  ].filter((v, i, a) => a.indexOf(v) === i); // Remove duplicates

  return enriched;
}

/**
 * Generate AI embedding for track
 * @param {Object} track - Track metadata
 * @returns {Promise<Array<number>>} Embedding vector
 */
async function generateTrackEmbedding(track) {
  try {
    return await geminiAPI.generateTrackEmbedding({
      title: track.title,
      artist: track.artist,
      description: track.description || '',
      tags: track.tags || [],
      genre: track.genre || ''
    });
  } catch (error) {
    console.error('Failed to generate embedding:', error);
    return null;
  }
}

/**
 * Analyze track mood and language
 * @param {Object} track - Track metadata
 * @returns {Promise<Object>} Analysis result
 */
async function analyzeTrack(track) {
  try {
    const analysis = await geminiAPI.analyzeTrack({
      title: track.title,
      artist: track.artist,
      description: track.description || '',
      tags: track.tags || []
    });
    return analysis;
  } catch (error) {
    console.error('Failed to analyze track:', error);
    // Fallback analysis
    return {
      mood: ['unknown'],
      language: detectLanguage(track.title + ' ' + track.artist),
      genre: 'unknown',
      energy: 'medium',
      tempo: 'medium',
      emotional_tone: 'neutral'
    };
  }
}

/**
 * Generate candidate tracks for recommendations
 * @param {Object} currentTrack - Currently playing track
 * @param {number} count - Number of candidates to generate
 * @returns {Promise<Array>} Array of candidate tracks
 */
async function generateCandidates(currentTrack, count = 20) {
  const candidates = new Map(); // Use Map to avoid duplicates

  try {
    // Strategy 1: Search by similar artists
    if (currentTrack.relatedArtists && currentTrack.relatedArtists.length > 0) {
      for (const artist of currentTrack.relatedArtists.slice(0, 3)) {
        const results = await youtubeAPI.searchMusicVideos(artist, 5);
        results.forEach(track => {
          if (track.videoId !== currentTrack.videoId) {
            candidates.set(track.videoId, track);
          }
        });
      }
    }

    // Strategy 2: Search by similar tracks from Last.fm
    if (currentTrack.similarTracks && currentTrack.similarTracks.length > 0) {
      for (const similar of currentTrack.similarTracks.slice(0, 5)) {
        const query = `${similar.artist} ${similar.name}`;
        const results = await youtubeAPI.searchMusicVideos(query, 3);
        results.forEach(track => {
          if (track.videoId !== currentTrack.videoId) {
            candidates.set(track.videoId, track);
          }
        });
      }
    }

    // Strategy 3: Search by tags/genre
    if (currentTrack.tags && currentTrack.tags.length > 0) {
      const tagQuery = currentTrack.tags.slice(0, 3).join(' ');
      const results = await youtubeAPI.searchMusicVideos(tagQuery, 5);
      results.forEach(track => {
        if (track.videoId !== currentTrack.videoId) {
          candidates.set(track.videoId, track);
        }
      });
    }

    // Strategy 4: Search by artist name
    const artistResults = await youtubeAPI.searchMusicVideos(currentTrack.artist, 5);
    artistResults.forEach(track => {
      if (track.videoId !== currentTrack.videoId) {
        candidates.set(track.videoId, track);
      }
    });

  } catch (error) {
    console.error('Error generating candidates:', error);
  }

  // Convert to array and limit
  return Array.from(candidates.values()).slice(0, count);
}

/**
 * Score a recommendation candidate
 * @param {Object} candidate - Candidate track
 * @param {Object} currentTrack - Currently playing track
 * @param {Object} preferences - User preferences
 * @param {Object} userPatterns - User language patterns
 * @returns {Promise<number>} Recommendation score (0-1)
 */
async function scoreCandidate(candidate, currentTrack, preferences, userPatterns) {
  let score = 0;

  // 1. Semantic Similarity (40% weight)
  if (currentTrack.embedding && candidate.embedding) {
    const similarity = cosineSimilarity(currentTrack.embedding, candidate.embedding);
    score += similarity * 0.4;
  } else {
    // Fallback: use basic similarity if embeddings unavailable
    score += 0.2;
  }

  // 2. Mood Match (30% weight)
  const moodMatch = calculateMoodMatch(
    currentTrack.moods || [],
    candidate.moods || []
  );
  score += moodMatch * 0.3 * preferences.discovery.moodSensitivity;

  // 3. Novelty Bonus (20% weight)
  const noveltyWeight = preferences.discovery.noveltyWeight || 0.2;
  const discoveryRatio = preferences.discovery.ratio / 100;
  const noveltyScore = 1 - (candidate.similarity || 0.5); // Inverse of similarity
  score += noveltyScore * noveltyWeight * discoveryRatio;

  // 4. Language Diversity (10% weight)
  const languageScore = await calculateLanguageIntroductionScore(
    candidate.language,
    currentTrack.language,
    userPatterns
  );
  score += languageScore;

  // 5. Blacklist penalty
  const blacklistScore = await getBlacklistScore(candidate.videoId);
  score *= blacklistScore;

  // 6. Language preference filter
  if (!preferences.languages.enabled.includes(candidate.language)) {
    score *= 0.1; // Heavy penalty for disabled languages
  }

  return Math.min(1.0, Math.max(0.0, score));
}

/**
 * Get recommendations for current track
 * @param {Object} currentTrack - Currently playing track
 * @param {number} count - Number of recommendations to return
 * @returns {Promise<Array>} Array of recommendation objects
 */
export async function getRecommendations(currentTrack, count = 5) {
  try {
    // Get user preferences
    const preferences = await getUserPreferences();
    const requestedCount = count || preferences.recommendations.count;

    // Enrich current track metadata
    const enrichedCurrent = await enrichTrackMetadata(currentTrack);
    
    // Generate embedding and analysis for current track
    const [embedding, analysis] = await Promise.all([
      generateTrackEmbedding(enrichedCurrent),
      analyzeTrack(enrichedCurrent)
    ]);

    enrichedCurrent.embedding = embedding;
    enrichedCurrent.moods = analysis.mood || [];
    enrichedCurrent.language = analysis.language || detectLanguage(enrichedCurrent.title);

    // Get user language patterns
    const userPatterns = await analyzeLanguagePatterns();

    // Generate candidate tracks
    const candidates = await generateCandidates(enrichedCurrent, requestedCount * 4);

    // Enrich and score each candidate
    const scoredCandidates = await Promise.all(
      candidates.map(async (candidate) => {
        try {
          // Enrich candidate
          const enriched = await enrichTrackMetadata(candidate);
          
          // Generate embedding and analysis
          const [candEmbedding, candAnalysis] = await Promise.all([
            generateTrackEmbedding(enriched),
            analyzeTrack(enriched)
          ]);

          enriched.embedding = candEmbedding;
          enriched.moods = candAnalysis.mood || [];
          enriched.language = candAnalysis.language || detectLanguage(enriched.title);

          // Score candidate
          const score = await scoreCandidate(
            enriched,
            enrichedCurrent,
            preferences,
            userPatterns
          );

          return {
            ...enriched,
            score,
            matchReason: generateMatchReason(enriched, enrichedCurrent, score)
          };
        } catch (error) {
          console.error('Error processing candidate:', error);
          return null;
        }
      })
    );

    // Filter and sort
    const minScore = preferences.recommendations.minScore || 0.5;
    const filtered = scoredCandidates
      .filter(c => c !== null && c.score >= minScore)
      .sort((a, b) => b.score - a.score)
      .slice(0, requestedCount);

    // Track recommendations shown
    filtered.forEach(rec => {
      trackRecommendationShown(rec, currentTrack.videoId);
    });

    return filtered;
  } catch (error) {
    console.error('Error generating recommendations:', error);
    return [];
  }
}

/**
 * Generate human-readable match reason
 * @param {Object} candidate - Candidate track
 * @param {Object} current - Current track
 * @param {number} score - Match score
 * @returns {string} Match reason description
 */
function generateMatchReason(candidate, current, score) {
  const reasons = [];

  if (candidate.artist === current.artist) {
    reasons.push('Same artist');
  }

  if (candidate.language !== current.language) {
    reasons.push('Cross-language discovery');
  }

  if (score > 0.8) {
    reasons.push('Highly similar');
  } else if (score > 0.6) {
    reasons.push('Similar vibe');
  } else {
    reasons.push('New discovery');
  }

  return reasons.join(' • ');
}


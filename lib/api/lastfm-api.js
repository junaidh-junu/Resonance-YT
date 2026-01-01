/**
 * Last.fm API Client
 * Handles interactions with Last.fm Web Services API
 */

import { API_CONFIG } from '../../config/api-config.js';
import { rateLimiter } from '../utils/rate-limiter.js';
import { getStorage, setStorage } from '../utils/storage-helper.js';

const CACHE_DURATION = 86400000; // 24 hours
const CACHE_PREFIX = 'lastfm_cache_';

/**
 * Get cached API response
 * @param {string} cacheKey - Cache key
 * @returns {Promise<Object|null>} Cached data or null
 */
async function getCached(cacheKey) {
  const cached = await getStorage(CACHE_PREFIX + cacheKey);
  if (!cached) return null;
  
  if (Date.now() - cached.timestamp > CACHE_DURATION) {
    await removeCached(cacheKey);
    return null;
  }
  
  return cached.data;
}

/**
 * Cache API response
 * @param {string} cacheKey - Cache key
 * @param {*} data - Data to cache
 */
async function setCached(cacheKey, data) {
  await setStorage(CACHE_PREFIX + cacheKey, {
    data,
    timestamp: Date.now()
  });
}

/**
 * Remove cached data
 * @param {string} cacheKey - Cache key
 */
async function removeCached(cacheKey) {
  const { removeStorage } = await import('../utils/storage-helper.js');
  await removeStorage(CACHE_PREFIX + cacheKey);
}

/**
 * Make API request to Last.fm
 * @param {string} method - Last.fm API method
 * @param {Object} params - Query parameters
 * @param {number} retries - Number of retries remaining
 * @returns {Promise<Object>} API response
 */
async function makeRequest(method, params = {}, retries = 3) {
  const url = new URL(API_CONFIG.lastfm.baseUrl);
  url.searchParams.append('method', method);
  url.searchParams.append('api_key', API_CONFIG.lastfm.key);
  url.searchParams.append('format', API_CONFIG.lastfm.format);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, value);
    }
  });

  try {
    const response = await fetch(url.toString());
    
    if (!response.ok) {
      if (response.status >= 500 && retries > 0) {
        await new Promise(resolve => setTimeout(resolve, 1000 * (4 - retries)));
        return makeRequest(method, params, retries - 1);
      }
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.error) {
      throw new Error(data.message || 'Last.fm API error');
    }

    return data;
  } catch (error) {
    if (retries > 0 && !error.message.includes('API error')) {
      await new Promise(resolve => setTimeout(resolve, 1000 * (4 - retries)));
      return makeRequest(method, params, retries - 1);
    }
    throw error;
  }
}

/**
 * Get similar tracks
 * @param {string} track - Track name
 * @param {string} artist - Artist name
 * @param {number} limit - Maximum number of results
 * @returns {Promise<Array>} Array of similar tracks
 */
export async function getSimilarTracks(track, artist, limit = 10) {
  const cacheKey = `similar_${track}_${artist}_${limit}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('lastfm', async () => {
    try {
      const response = await makeRequest('track.getSimilar', {
        track,
        artist,
        limit
      });

      const tracks = (response.similartracks?.track || []).map(item => ({
        name: item.name,
        artist: item.artist.name,
        match: parseFloat(item.match || 0)
      }));

      await setCached(cacheKey, tracks);
      return tracks;
    } catch (error) {
      console.error('Error fetching similar tracks:', error);
      return []; // Return empty array on error
    }
  });
}

/**
 * Get top tags for a track
 * @param {string} track - Track name
 * @param {string} artist - Artist name
 * @returns {Promise<Array>} Array of tags
 */
export async function getTrackTags(track, artist) {
  const cacheKey = `tags_${track}_${artist}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('lastfm', async () => {
    try {
      const response = await makeRequest('track.getTopTags', {
        track,
        artist
      });

      const tags = (response.toptags?.tag || []).map(tag => ({
        name: tag.name,
        count: parseInt(tag.count || 0)
      }));

      await setCached(cacheKey, tags);
      return tags;
    } catch (error) {
      console.error('Error fetching track tags:', error);
      return []; // Return empty array on error
    }
  });
}

/**
 * Get track information
 * @param {string} track - Track name
 * @param {string} artist - Artist name
 * @returns {Promise<Object>} Track information
 */
export async function getTrackInfo(track, artist) {
  const cacheKey = `info_${track}_${artist}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('lastfm', async () => {
    try {
      const response = await makeRequest('track.getInfo', {
        track,
        artist
      });

      const trackInfo = response.track;
      if (!trackInfo) {
        throw new Error('Track not found');
      }

      const info = {
        name: trackInfo.name,
        artist: trackInfo.artist?.name || artist,
        album: trackInfo.album?.title,
        duration: parseInt(trackInfo.duration || 0),
        playcount: parseInt(trackInfo.playcount || 0),
        listeners: parseInt(trackInfo.listeners || 0),
        wiki: trackInfo.wiki?.content || trackInfo.wiki?.summary,
        tags: (trackInfo.toptags?.tag || []).map(tag => tag.name),
        url: trackInfo.url
      };

      await setCached(cacheKey, info);
      return info;
    } catch (error) {
      console.error('Error fetching track info:', error);
      return null; // Return null on error
    }
  });
}

/**
 * Get artist information
 * @param {string} artist - Artist name
 * @returns {Promise<Object>} Artist information
 */
export async function getArtistInfo(artist) {
  const cacheKey = `artist_${artist}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('lastfm', async () => {
    try {
      const response = await makeRequest('artist.getInfo', {
        artist
      });

      const artistInfo = response.artist;
      if (!artistInfo) {
        throw new Error('Artist not found');
      }

      const info = {
        name: artistInfo.name,
        mbid: artistInfo.mbid,
        playcount: parseInt(artistInfo.stats?.playcount || 0),
        listeners: parseInt(artistInfo.stats?.listeners || 0),
        bio: artistInfo.bio?.content || artistInfo.bio?.summary,
        tags: (artistInfo.tags?.tag || []).map(tag => tag.name),
        similar: (artistInfo.similar?.artist || []).map(artist => artist.name),
        url: artistInfo.url
      };

      await setCached(cacheKey, info);
      return info;
    } catch (error) {
      console.error('Error fetching artist info:', error);
      return null; // Return null on error
    }
  });
}

/**
 * Search for tracks
 * @param {string} query - Search query
 * @param {number} limit - Maximum number of results
 * @returns {Promise<Array>} Array of search results
 */
export async function searchTracks(query, limit = 10) {
  const cacheKey = `search_${query}_${limit}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('lastfm', async () => {
    try {
      const response = await makeRequest('track.search', {
        track: query,
        limit
      });

      const tracks = (response.results?.trackmatches?.track || []).map(item => ({
        name: item.name,
        artist: item.artist,
        listeners: parseInt(item.listeners || 0),
        url: item.url
      }));

      await setCached(cacheKey, tracks);
      return tracks;
    } catch (error) {
      console.error('Error searching tracks:', error);
      return []; // Return empty array on error
    }
  });
}


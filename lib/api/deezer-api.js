/**
 * Deezer API Client
 * Handles interactions with Deezer Public API
 */

import { API_CONFIG } from '../../config/api-config.js';
import { rateLimiter } from '../utils/rate-limiter.js';
import { getStorage, setStorage } from '../utils/storage-helper.js';

const CACHE_DURATION = 86400000; // 24 hours
const CACHE_PREFIX = 'deezer_cache_';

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
 * Make API request to Deezer
 * @param {string} endpoint - API endpoint
 * @param {Object} params - Query parameters
 * @param {number} retries - Number of retries remaining
 * @returns {Promise<Object>} API response
 */
async function makeRequest(endpoint, params = {}, retries = 3) {
  const url = new URL(endpoint, API_CONFIG.deezer.baseUrl);
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, value);
    }
  });

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.deezer.timeout);

    const response = await fetch(url.toString(), {
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status >= 500 && retries > 0) {
        await new Promise(resolve => setTimeout(resolve, 1000 * (4 - retries)));
        return makeRequest(endpoint, params, retries - 1);
      }
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.error) {
      throw new Error(data.error.message || 'Deezer API error');
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    
    if (retries > 0 && !error.message.includes('API error')) {
      await new Promise(resolve => setTimeout(resolve, 1000 * (4 - retries)));
      return makeRequest(endpoint, params, retries - 1);
    }
    throw error;
  }
}

/**
 * Search for tracks
 * @param {string} query - Search query
 * @param {number} limit - Maximum number of results
 * @returns {Promise<Array>} Array of track results
 */
export async function searchTracks(query, limit = 10) {
  const cacheKey = `search_${query}_${limit}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('deezer', async () => {
    try {
      const response = await makeRequest('/search', {
        q: query,
        limit
      });

      const tracks = (response.data || []).map(item => ({
        id: item.id,
        title: item.title,
        artist: item.artist.name,
        artistId: item.artist.id,
        album: item.album.title,
        albumId: item.album.id,
        duration: item.duration,
        preview: item.preview,
        link: item.link
      }));

      await setCached(cacheKey, tracks);
      return tracks;
    } catch (error) {
      console.error('Error searching tracks:', error);
      return []; // Return empty array on error
    }
  });
}

/**
 * Get artist information
 * @param {number} artistId - Deezer artist ID
 * @returns {Promise<Object>} Artist information
 */
export async function getArtistInfo(artistId) {
  const cacheKey = `artist_${artistId}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('deezer', async () => {
    try {
      const response = await makeRequest(`/artist/${artistId}`);

      const info = {
        id: response.id,
        name: response.name,
        link: response.link,
        picture: response.picture,
        pictureSmall: response.picture_small,
        pictureMedium: response.picture_medium,
        pictureBig: response.picture_big,
        pictureXl: response.picture_xl,
        nbAlbum: response.nb_album,
        nbFan: response.nb_fan,
        radio: response.radio,
        tracklist: response.tracklist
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
 * Get related artists
 * @param {number} artistId - Deezer artist ID
 * @returns {Promise<Array>} Array of related artists
 */
export async function getRelatedArtists(artistId) {
  const cacheKey = `related_${artistId}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('deezer', async () => {
    try {
      const response = await makeRequest(`/artist/${artistId}/related`);

      const artists = (response.data || []).map(artist => ({
        id: artist.id,
        name: artist.name,
        picture: artist.picture,
        link: artist.link
      }));

      await setCached(cacheKey, artists);
      return artists;
    } catch (error) {
      console.error('Error fetching related artists:', error);
      return []; // Return empty array on error
    }
  });
}

/**
 * Get artist's top tracks
 * @param {number} artistId - Deezer artist ID
 * @param {number} limit - Maximum number of results
 * @returns {Promise<Array>} Array of top tracks
 */
export async function getArtistTopTracks(artistId, limit = 10) {
  const cacheKey = `top_${artistId}_${limit}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('deezer', async () => {
    try {
      const response = await makeRequest(`/artist/${artistId}/top`, {
        limit
      });

      const tracks = (response.data || []).map(item => ({
        id: item.id,
        title: item.title,
        duration: item.duration,
        preview: item.preview,
        link: item.link
      }));

      await setCached(cacheKey, tracks);
      return tracks;
    } catch (error) {
      console.error('Error fetching artist top tracks:', error);
      return []; // Return empty array on error
    }
  });
}

/**
 * Search for artist by name
 * @param {string} artistName - Artist name
 * @returns {Promise<Object|null>} Artist information or null
 */
export async function searchArtist(artistName) {
  try {
    const tracks = await searchTracks(artistName, 1);
    if (tracks.length > 0 && tracks[0].artistId) {
      return await getArtistInfo(tracks[0].artistId);
    }
    return null;
  } catch (error) {
    console.error('Error searching artist:', error);
    return null;
  }
}


/**
 * YouTube Data API v3 Client
 * Handles all interactions with YouTube Data API
 */

import { API_CONFIG } from '../../config/api-config.js';
import { rateLimiter } from '../utils/rate-limiter.js';
import { getStorage, setStorage } from '../utils/storage-helper.js';

const CACHE_DURATION = 3600000; // 1 hour in milliseconds
const CACHE_PREFIX = 'youtube_cache_';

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
 * Make API request with error handling and retry logic
 * @param {string} endpoint - API endpoint
 * @param {Object} params - Query parameters
 * @param {number} retries - Number of retries remaining
 * @returns {Promise<Object>} API response
 */
async function makeRequest(endpoint, params = {}, retries = 3) {
  const url = new URL(endpoint, API_CONFIG.youtube.baseUrl);
  url.searchParams.append('key', API_CONFIG.youtube.key);
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, value);
    }
  });

  try {
    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: response.statusText } }));
      
      if (response.status === 403 && error.error?.message?.includes('quota')) {
        throw new Error('YouTube API quota exceeded');
      }
      
      if (response.status >= 500 && retries > 0) {
        // Retry on server errors
        await new Promise(resolve => setTimeout(resolve, 1000 * (4 - retries)));
        return makeRequest(endpoint, params, retries - 1);
      }
      
      throw new Error(error.error?.message || `API request failed: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    if (retries > 0 && !error.message.includes('quota')) {
      await new Promise(resolve => setTimeout(resolve, 1000 * (4 - retries)));
      return makeRequest(endpoint, params, retries - 1);
    }
    throw error;
  }
}

/**
 * Get video details by video ID
 * @param {string} videoId - YouTube video ID
 * @returns {Promise<Object>} Video details
 */
export async function getVideoDetails(videoId) {
  const cacheKey = `video_${videoId}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('youtube', async () => {
    try {
      const response = await makeRequest('/videos', {
        part: 'snippet,contentDetails,statistics',
        id: videoId
      });

      if (response.items && response.items.length > 0) {
        const video = response.items[0];
        const details = {
          videoId: video.id,
          title: video.snippet.title,
          description: video.snippet.description,
          channelId: video.snippet.channelId,
          channelTitle: video.snippet.channelTitle,
          publishedAt: video.snippet.publishedAt,
          tags: video.snippet.tags || [],
          categoryId: video.snippet.categoryId,
          duration: video.contentDetails.duration,
          viewCount: parseInt(video.statistics.viewCount || 0),
          likeCount: parseInt(video.statistics.likeCount || 0),
          thumbnail: video.snippet.thumbnails?.high?.url || video.snippet.thumbnails?.default?.url
        };

        await setCached(cacheKey, details);
        return details;
      }

      throw new Error('Video not found');
    } catch (error) {
      console.error('Error fetching video details:', error);
      throw error;
    }
  });
}

/**
 * Search for videos on YouTube
 * @param {string} query - Search query
 * @param {Object} options - Search options
 * @returns {Promise<Array>} Array of video results
 */
export async function searchVideos(query, options = {}) {
  const {
    maxResults = 10,
    videoCategoryId = 10, // Music category
    type = 'video'
  } = options;

  const cacheKey = `search_${query}_${maxResults}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('youtube', async () => {
    try {
      const response = await makeRequest('/search', {
        part: 'snippet',
        q: query,
        type,
        videoCategoryId,
        maxResults,
        safeSearch: 'none'
      });

      const videos = (response.items || []).map(item => ({
        videoId: item.id.videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        channelId: item.snippet.channelId,
        channelTitle: item.snippet.channelTitle,
        publishedAt: item.snippet.publishedAt,
        thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url
      }));

      await setCached(cacheKey, videos);
      return videos;
    } catch (error) {
      console.error('Error searching videos:', error);
      throw error;
    }
  });
}

/**
 * Search for music videos specifically
 * @param {string} query - Search query (e.g., "artist song")
 * @param {number} maxResults - Maximum number of results
 * @returns {Promise<Array>} Array of music video results
 */
export async function searchMusicVideos(query, maxResults = 10) {
  return searchVideos(query, {
    maxResults,
    videoCategoryId: 10, // Music
    type: 'video'
  });
}

/**
 * Get channel information
 * @param {string} channelId - YouTube channel ID
 * @returns {Promise<Object>} Channel details
 */
export async function getChannelInfo(channelId) {
  const cacheKey = `channel_${channelId}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  return rateLimiter.execute('youtube', async () => {
    try {
      const response = await makeRequest('/channels', {
        part: 'snippet,statistics',
        id: channelId
      });

      if (response.items && response.items.length > 0) {
        const channel = response.items[0];
        const info = {
          channelId: channel.id,
          title: channel.snippet.title,
          description: channel.snippet.description,
          subscriberCount: parseInt(channel.statistics.subscriberCount || 0),
          videoCount: parseInt(channel.statistics.videoCount || 0),
          thumbnail: channel.snippet.thumbnails?.high?.url || channel.snippet.thumbnails?.default?.url
        };

        await setCached(cacheKey, info);
        return info;
      }

      throw new Error('Channel not found');
    } catch (error) {
      console.error('Error fetching channel info:', error);
      throw error;
    }
  });
}


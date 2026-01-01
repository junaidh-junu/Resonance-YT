/**
 * API Configuration Template
 * 
 * Copy this file to api-config.js and fill in your actual API keys.
 * DO NOT commit api-config.js to version control.
 */

export const API_CONFIG = {
  youtube: {
    baseUrl: 'https://www.googleapis.com/youtube/v3',
    key: 'YOUR_YOUTUBE_API_KEY_HERE',
    quotaLimit: 10000, // units per day
    defaultParams: {
      part: 'snippet,contentDetails,statistics'
    }
  },
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    key: 'YOUR_GEMINI_API_KEY_HERE',
    models: {
      embedding: 'gemini-embedding-001',
      generation: 'gemini-2.5-flash'
    },
    rateLimit: {
      embedding: 1500, // requests per day (free tier)
      generation: 1000 // requests per day (free tier)
    }
  },
  lastfm: {
    baseUrl: 'http://ws.audioscrobbler.com/2.0',
    key: 'YOUR_LASTFM_API_KEY_HERE',
    rateLimit: 5, // requests per second
    format: 'json'
  },
  deezer: {
    baseUrl: 'https://api.deezer.com',
    rateLimit: 10, // requests per second
    timeout: 5000 // milliseconds
  }
};


/**
 * Background Service Worker
 * Main orchestration layer for the extension
 */

import * as recommendationEngine from './lib/core/recommendation-engine.js';
import * as queueManager from './lib/core/queue-manager.js';
import * as blacklistManager from './lib/core/blacklist-manager.js';
import * as preferenceManager from './lib/core/preference-manager.js';
import * as analyticsTracker from './lib/core/analytics-tracker.js';
import { addToBlacklist } from './lib/utils/storage-helper.js';

let currentTrack = null;
let currentRecommendations = [];

/**
 * Handle track change
 */
async function handleTrackChange(track) {
  try {
    currentTrack = track;

    // Add previous track to blacklist if it exists
    if (currentTrack?.videoId) {
      await blacklistManager.addTrackToBlacklist(currentTrack.videoId);
    }

    // Clean expired blacklist entries periodically
    if (Math.random() < 0.1) { // 10% chance on each track change
      await blacklistManager.cleanExpiredBlacklist();
    }

    // Get preferences to check if we should auto-generate recommendations
    const preferences = await preferenceManager.getUserPreferences();
    
    if (preferences.recommendations.refreshOnTrackChange) {
      // Generate recommendations in background (don't await)
      generateRecommendations().catch(err => {
        console.error('Error generating recommendations:', err);
      });
    }
  } catch (error) {
    console.error('Error handling track change:', error);
  }
}

/**
 * Generate recommendations for current track
 */
async function generateRecommendations(count = 5) {
  try {
    if (!currentTrack) {
      return [];
    }

    const recommendations = await recommendationEngine.getRecommendations(
      currentTrack,
      count
    );

    currentRecommendations = recommendations;
    return recommendations;
  } catch (error) {
    console.error('Error generating recommendations:', error);
    return [];
  }
}

/**
 * Handle adding recommendation to queue
 */
async function handleAddToQueue(videoId) {
  try {
    const success = await queueManager.addToQueue(videoId);
    
    if (success) {
      await analyticsTracker.trackRecommendationAccepted(videoId);
    }

    return { success };
  } catch (error) {
    console.error('Error adding to queue:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Main message handler
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      switch (message.action) {
        case 'trackChanged':
          await handleTrackChange(message.track);
          sendResponse({ success: true });
          break;

        case 'getCurrentTrack':
          sendResponse({ track: currentTrack });
          break;

        case 'getRecommendations':
          const recommendations = await generateRecommendations(message.count);
          sendResponse({ recommendations });
          break;

        case 'addToQueue':
          const queueResult = await handleAddToQueue(message.videoId);
          sendResponse(queueResult);
          break;

        case 'getPreferences':
          const preferences = await preferenceManager.getUserPreferences();
          sendResponse({ preferences });
          break;

        case 'updatePreferences':
          await preferenceManager.updatePreferences(message.preferences);
          sendResponse({ success: true });
          break;

        case 'getBlacklist':
          const blacklist = await blacklistManager.getAllBlacklistedIds();
          sendResponse({ blacklist });
          break;

        case 'removeFromBlacklist':
          await blacklistManager.removeTrackFromBlacklist(message.videoId);
          sendResponse({ success: true });
          break;

        case 'getAnalytics':
          const stats = await analyticsTracker.getAnalyticsStats();
          const acceptanceRate = await analyticsTracker.getAcceptanceRate();
          const skipRate = await analyticsTracker.getSkipRate();
          const languageDistribution = await analyticsTracker.getLanguageDistribution();
          sendResponse({
            stats,
            acceptanceRate,
            skipRate,
            languageDistribution
          });
          break;

        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ error: error.message });
    }
  })();

  return true; // Indicates we will send a response asynchronously
});

/**
 * Setup periodic tasks
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'cleanBlacklist') {
    await blacklistManager.cleanExpiredBlacklist();
  }
});

// Create alarm for periodic blacklist cleanup (daily)
chrome.alarms.create('cleanBlacklist', { periodInMinutes: 24 * 60 });

// Clean blacklist on startup
blacklistManager.cleanExpiredBlacklist().catch(err => {
  console.error('Error cleaning blacklist on startup:', err);
});


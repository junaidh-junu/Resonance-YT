/**
 * Analytics Tracker
 * Tracks recommendation performance and user engagement
 */

import { getStorage, setStorage, addToRecommendationHistory } from '../utils/storage-helper.js';
import { getPreferences } from '../utils/storage-helper.js';

/**
 * Track recommendation shown to user
 * @param {Object} recommendation - Recommendation object
 * @param {string} currentTrackId - Currently playing track ID
 * @returns {Promise<void>}
 */
export async function trackRecommendationShown(recommendation, currentTrackId) {
  const preferences = await getPreferences();
  if (!preferences.analytics.enabled) return;

  await addToRecommendationHistory({
    type: 'shown',
    recommendationId: recommendation.videoId,
    currentTrackId,
    score: recommendation.score,
    timestamp: Date.now()
  });
}

/**
 * Track recommendation accepted (added to queue)
 * @param {string} recommendationId - Recommendation video ID
 * @returns {Promise<void>}
 */
export async function trackRecommendationAccepted(recommendationId) {
  const preferences = await getPreferences();
  if (!preferences.analytics.enabled || !preferences.analytics.trackAcceptance) return;

  await addToRecommendationHistory({
    type: 'accepted',
    recommendationId,
    timestamp: Date.now()
  });

  // Update acceptance statistics
  const stats = await getAnalyticsStats();
  stats.accepted = (stats.accepted || 0) + 1;
  await setStorage('analyticsStats', stats);
}

/**
 * Track recommendation skipped
 * @param {string} recommendationId - Recommendation video ID
 * @returns {Promise<void>}
 */
export async function trackRecommendationSkipped(recommendationId) {
  const preferences = await getPreferences();
  if (!preferences.analytics.enabled || !preferences.analytics.trackSkips) return;

  await addToRecommendationHistory({
    type: 'skipped',
    recommendationId,
    timestamp: Date.now()
  });

  // Update skip statistics
  const stats = await getAnalyticsStats();
  stats.skipped = (stats.skipped || 0) + 1;
  await setStorage('analyticsStats', stats);
}

/**
 * Track language discovery
 * @param {string} languageCode - Discovered language code
 * @returns {Promise<void>}
 */
export async function trackLanguageDiscovery(languageCode) {
  const preferences = await getPreferences();
  if (!preferences.analytics.enabled || !preferences.analytics.trackLanguageDistribution) return;

  const stats = await getAnalyticsStats();
  if (!stats.languageDistribution) {
    stats.languageDistribution = {};
  }
  stats.languageDistribution[languageCode] = (stats.languageDistribution[languageCode] || 0) + 1;
  await setStorage('analyticsStats', stats);
}

/**
 * Get analytics statistics
 * @returns {Promise<Object>} Analytics statistics
 */
export async function getAnalyticsStats() {
  return await getStorage('analyticsStats', {
    shown: 0,
    accepted: 0,
    skipped: 0,
    languageDistribution: {}
  });
}

/**
 * Get recommendation acceptance rate
 * @returns {Promise<number>} Acceptance rate (0-1)
 */
export async function getAcceptanceRate() {
  const stats = await getAnalyticsStats();
  const total = stats.shown || 0;
  if (total === 0) return 0;
  return (stats.accepted || 0) / total;
}

/**
 * Get skip rate
 * @returns {Promise<number>} Skip rate (0-1)
 */
export async function getSkipRate() {
  const stats = await getAnalyticsStats();
  const total = stats.shown || 0;
  if (total === 0) return 0;
  return (stats.skipped || 0) / total;
}

/**
 * Get language distribution
 * @returns {Promise<Object>} Language distribution object
 */
export async function getLanguageDistribution() {
  const stats = await getAnalyticsStats();
  return stats.languageDistribution || {};
}

/**
 * Reset analytics statistics
 * @returns {Promise<void>}
 */
export async function resetAnalytics() {
  await setStorage('analyticsStats', {
    shown: 0,
    accepted: 0,
    skipped: 0,
    languageDistribution: {}
  });
}


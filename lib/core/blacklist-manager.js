/**
 * Blacklist Manager
 * Manages track blacklist to prevent repetitive recommendations
 */

import { getBlacklist, addToBlacklist, removeFromBlacklist } from '../utils/storage-helper.js';
import { getPreferences } from '../utils/storage-helper.js';

/**
 * Add track to blacklist
 * @param {string} videoId - YouTube video ID
 * @returns {Promise<void>}
 */
export async function addTrackToBlacklist(videoId) {
  await addToBlacklist(videoId, Date.now());
}

/**
 * Remove track from blacklist
 * @param {string} videoId - YouTube video ID
 * @returns {Promise<void>}
 */
export async function removeTrackFromBlacklist(videoId) {
  await removeFromBlacklist(videoId);
}

/**
 * Check if track is in blacklist
 * @param {string} videoId - YouTube video ID
 * @returns {Promise<boolean>} True if track is blacklisted
 */
export async function isBlacklisted(videoId) {
  const blacklist = await getBlacklist();
  return videoId in blacklist;
}

/**
 * Clean expired entries from blacklist
 * @returns {Promise<number>} Number of entries removed
 */
export async function cleanExpiredBlacklist() {
  const preferences = await getPreferences();
  const duration = preferences.blacklist.duration * 24 * 60 * 60 * 1000; // Convert days to ms
  const expiryTime = Date.now() - duration;

  const blacklist = await getBlacklist();
  let removedCount = 0;

  for (const [videoId, timestamp] of Object.entries(blacklist)) {
    if (timestamp < expiryTime) {
      await removeFromBlacklist(videoId);
      removedCount++;
    }
  }

  return removedCount;
}

/**
 * Get blacklist score for a track (graduated scoring)
 * Returns 0 if fully blacklisted, or a reduced score based on recency
 * @param {string} videoId - YouTube video ID
 * @returns {Promise<number>} Score multiplier (0-1)
 */
export async function getBlacklistScore(videoId) {
  const preferences = await getPreferences();
  
  if (!preferences.blacklist.enabled) {
    return 1.0; // No blacklist penalty
  }

  if (!preferences.blacklist.graduatedScoring) {
    // Binary blacklist: return 0 if blacklisted
    const blacklisted = await isBlacklisted(videoId);
    return blacklisted ? 0 : 1.0;
  }

  // Graduated scoring: reduce score based on recency
  const blacklist = await getBlacklist();
  const timestamp = blacklist[videoId];

  if (!timestamp) {
    return 1.0; // Not in blacklist
  }

  const duration = preferences.blacklist.duration * 24 * 60 * 60 * 1000;
  const age = Date.now() - timestamp;
  const progress = age / duration; // 0 (just played) to 1 (expired)

  // Linear decay: score increases as track ages
  // Recently played (progress = 0): score = 0.1
  // About to expire (progress = 1): score = 0.9
  return Math.max(0.1, 0.1 + (progress * 0.8));
}

/**
 * Get all blacklisted video IDs
 * @returns {Promise<Array<string>>} Array of blacklisted video IDs
 */
export async function getAllBlacklistedIds() {
  const blacklist = await getBlacklist();
  return Object.keys(blacklist);
}

/**
 * Get blacklist statistics
 * @returns {Promise<Object>} Blacklist statistics
 */
export async function getBlacklistStats() {
  const blacklist = await getBlacklist();
  const preferences = await getPreferences();
  const duration = preferences.blacklist.duration * 24 * 60 * 60 * 1000;
  const expiryTime = Date.now() - duration;

  const total = Object.keys(blacklist).length;
  const expired = Object.values(blacklist).filter(ts => ts < expiryTime).length;
  const active = total - expired;

  return {
    total,
    active,
    expired
  };
}


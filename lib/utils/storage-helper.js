/**
 * Chrome Storage Helper Utilities
 * Provides convenient wrappers for Chrome Storage API
 */

/**
 * Get a value from Chrome storage
 * @param {string} key - Storage key
 * @param {*} defaultValue - Default value if key doesn't exist
 * @returns {Promise<*>} The stored value or default
 */
export async function getStorage(key, defaultValue = null) {
  try {
    const result = await chrome.storage.local.get([key]);
    return result[key] !== undefined ? result[key] : defaultValue;
  } catch (error) {
    console.error(`Error getting storage key "${key}":`, error);
    return defaultValue;
  }
}

/**
 * Set a value in Chrome storage
 * @param {string} key - Storage key
 * @param {*} value - Value to store
 * @returns {Promise<void>}
 */
export async function setStorage(key, value) {
  try {
    await chrome.storage.local.set({ [key]: value });
  } catch (error) {
    console.error(`Error setting storage key "${key}":`, error);
    throw error;
  }
}

/**
 * Get multiple values from Chrome storage
 * @param {string[]} keys - Array of storage keys
 * @returns {Promise<Object>} Object with key-value pairs
 */
export async function getMultipleStorage(keys) {
  try {
    return await chrome.storage.local.get(keys);
  } catch (error) {
    console.error('Error getting multiple storage keys:', error);
    return {};
  }
}

/**
 * Set multiple values in Chrome storage
 * @param {Object} items - Object with key-value pairs to store
 * @returns {Promise<void>}
 */
export async function setMultipleStorage(items) {
  try {
    await chrome.storage.local.set(items);
  } catch (error) {
    console.error('Error setting multiple storage keys:', error);
    throw error;
  }
}

/**
 * Remove a key from Chrome storage
 * @param {string} key - Storage key to remove
 * @returns {Promise<void>}
 */
export async function removeStorage(key) {
  try {
    await chrome.storage.local.remove([key]);
  } catch (error) {
    console.error(`Error removing storage key "${key}":`, error);
    throw error;
  }
}

/**
 * Clear all Chrome storage
 * @returns {Promise<void>}
 */
export async function clearStorage() {
  try {
    await chrome.storage.local.clear();
  } catch (error) {
    console.error('Error clearing storage:', error);
    throw error;
  }
}

/**
 * Get user preferences with defaults
 * @returns {Promise<Object>} User preferences object
 */
export async function getPreferences() {
  const { DEFAULT_PREFERENCES } = await import('../../config/default-preferences.js');
  const stored = await getStorage('preferences', {});
  return { ...DEFAULT_PREFERENCES, ...stored };
}

/**
 * Save user preferences
 * @param {Object} preferences - Preferences object to save
 * @returns {Promise<void>}
 */
export async function savePreferences(preferences) {
  await setStorage('preferences', preferences);
}

/**
 * Get blacklist from storage
 * @returns {Promise<Object>} Blacklist object with videoIds as keys
 */
export async function getBlacklist() {
  return await getStorage('blacklist', {});
}

/**
 * Add track to blacklist
 * @param {string} videoId - YouTube video ID
 * @param {number} timestamp - Timestamp when track was played (default: now)
 * @returns {Promise<void>}
 */
export async function addToBlacklist(videoId, timestamp = Date.now()) {
  const blacklist = await getBlacklist();
  blacklist[videoId] = timestamp;
  await setStorage('blacklist', blacklist);
}

/**
 * Remove track from blacklist
 * @param {string} videoId - YouTube video ID
 * @returns {Promise<void>}
 */
export async function removeFromBlacklist(videoId) {
  const blacklist = await getBlacklist();
  delete blacklist[videoId];
  await setStorage('blacklist', blacklist);
}

/**
 * Get recommendation history
 * @returns {Promise<Array>} Array of recommendation history entries
 */
export async function getRecommendationHistory() {
  return await getStorage('recommendationHistory', []);
}

/**
 * Add entry to recommendation history
 * @param {Object} entry - History entry object
 * @returns {Promise<void>}
 */
export async function addToRecommendationHistory(entry) {
  const history = await getRecommendationHistory();
  history.unshift({
    ...entry,
    timestamp: Date.now()
  });
  // Keep only last 100 entries
  const trimmed = history.slice(0, 100);
  await setStorage('recommendationHistory', trimmed);
}


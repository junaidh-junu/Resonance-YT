/**
 * Preference Manager
 * Handles user preference management and persistence
 */

import { getPreferences, savePreferences } from '../utils/storage-helper.js';
import { DEFAULT_PREFERENCES } from '../../config/default-preferences.js';

/**
 * Get user preferences
 * @returns {Promise<Object>} User preferences object
 */
export async function getUserPreferences() {
  return await getPreferences();
}

/**
 * Update user preferences
 * @param {Object} updates - Partial preferences object to update
 * @returns {Promise<void>}
 */
export async function updatePreferences(updates) {
  const current = await getPreferences();
  const merged = { ...current, ...updates };
  await savePreferences(merged);
}

/**
 * Reset preferences to defaults
 * @returns {Promise<void>}
 */
export async function resetPreferences() {
  await savePreferences(DEFAULT_PREFERENCES);
}

/**
 * Update language preferences
 * @param {Object} languageSettings - Language preference updates
 * @returns {Promise<void>}
 */
export async function updateLanguagePreferences(languageSettings) {
  const preferences = await getPreferences();
  preferences.languages = { ...preferences.languages, ...languageSettings };
  await savePreferences(preferences);
}

/**
 * Update discovery settings
 * @param {Object} discoverySettings - Discovery preference updates
 * @returns {Promise<void>}
 */
export async function updateDiscoverySettings(discoverySettings) {
  const preferences = await getPreferences();
  preferences.discovery = { ...preferences.discovery, ...discoverySettings };
  await savePreferences(preferences);
}

/**
 * Update auto-queue settings
 * @param {Object} autoQueueSettings - Auto-queue preference updates
 * @returns {Promise<void>}
 */
export async function updateAutoQueueSettings(autoQueueSettings) {
  const preferences = await getPreferences();
  preferences.autoQueue = { ...preferences.autoQueue, ...autoQueueSettings };
  await savePreferences(preferences);
}

/**
 * Update blacklist settings
 * @param {Object} blacklistSettings - Blacklist preference updates
 * @returns {Promise<void>}
 */
export async function updateBlacklistSettings(blacklistSettings) {
  const preferences = await getPreferences();
  preferences.blacklist = { ...preferences.blacklist, ...blacklistSettings };
  await savePreferences(preferences);
}

/**
 * Check if a language is enabled
 * @param {string} languageCode - Language code to check
 * @returns {Promise<boolean>} True if language is enabled
 */
export async function isLanguageEnabled(languageCode) {
  const preferences = await getPreferences();
  return preferences.languages.enabled.includes(languageCode);
}

/**
 * Get discovery ratio
 * @returns {Promise<number>} Discovery ratio (0-100)
 */
export async function getDiscoveryRatio() {
  const preferences = await getPreferences();
  return preferences.discovery.ratio;
}

/**
 * Get auto-queue mode
 * @returns {Promise<string>} Auto-queue mode ('manual', 'semi-auto', 'full-auto')
 */
export async function getAutoQueueMode() {
  const preferences = await getPreferences();
  return preferences.autoQueue.mode;
}

/**
 * Check if auto-queue is enabled
 * @returns {Promise<boolean>} True if auto-queue is enabled
 */
export async function isAutoQueueEnabled() {
  const preferences = await getPreferences();
  return preferences.autoQueue.enabled;
}


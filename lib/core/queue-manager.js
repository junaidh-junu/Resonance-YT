/**
 * Queue Manager
 * Handles YouTube Music queue operations
 */

/**
 * Add track to YouTube Music queue via content script
 * @param {string} videoId - YouTube video ID
 * @returns {Promise<boolean>} True if successful
 */
export async function addToQueue(videoId) {
  try {
    // Get active YouTube Music tab
    const tabs = await chrome.tabs.query({ url: 'https://music.youtube.com/*' });
    if (tabs.length === 0) {
      throw new Error('YouTube Music tab not found');
    }

    const tab = tabs[0];

    // Send message to content script to add to queue
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'addToQueue',
      videoId
    });

    return response?.success === true;
  } catch (error) {
    console.error('Error adding to queue:', error);
    return false;
  }
}

/**
 * Get current queue from YouTube Music
 * @returns {Promise<Array>} Array of queued tracks
 */
export async function getQueue() {
  try {
    const tabs = await chrome.tabs.query({ url: 'https://music.youtube.com/*' });
    if (tabs.length === 0) {
      return [];
    }

    const tab = tabs[0];
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'getQueue'
    });

    return response?.queue || [];
  } catch (error) {
    console.error('Error getting queue:', error);
    return [];
  }
}

/**
 * Check if track is already in queue
 * @param {string} videoId - YouTube video ID
 * @returns {Promise<boolean>} True if track is in queue
 */
export async function isInQueue(videoId) {
  const queue = await getQueue();
  return queue.some(track => track.videoId === videoId);
}


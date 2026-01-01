/**
 * Content Script
 * Injected into YouTube Music to monitor playback and interact with the player
 */

class YouTubeMusicObserver {
  constructor() {
    this.currentTrack = null;
    this.observer = null;
    this.playbackInterval = null;
    this.lastTrackId = null;
  }

  /**
   * Start observing YouTube Music playback
   */
  start() {
    this.observePlayback();
    this.setupMessageListener();
    
    // Initial track detection
    setTimeout(() => {
      this.detectCurrentTrack();
    }, 1000);
  }

  /**
   * Observe DOM for track changes
   */
  observePlayback() {
    // Use MutationObserver to watch for track changes
    this.observer = new MutationObserver(() => {
      this.detectCurrentTrack();
    });

    // Observe the main content area
    const targetNode = document.body;
    if (targetNode) {
      this.observer.observe(targetNode, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'aria-label']
      });
    }

    // Also poll periodically as backup
    this.playbackInterval = setInterval(() => {
      this.detectCurrentTrack();
    }, 2000);
  }

  /**
   * Detect currently playing track from DOM
   */
  detectCurrentTrack() {
    try {
      // Method 1: Try to find track info in title
      const titleElement = document.querySelector('ytmusic-player-bar .title');
      const artistElement = document.querySelector('ytmusic-player-bar .byline');
      
      if (!titleElement || !artistElement) {
        return;
      }

      const title = titleElement.textContent?.trim();
      const artist = artistElement.textContent?.trim()?.replace(/^by\s+/i, '');

      if (!title || !artist) {
        return;
      }

      // Get video ID from URL or player
      const videoId = this.getVideoId();

      if (!videoId) {
        return;
      }

      // Check if track changed
      if (this.lastTrackId === videoId) {
        return; // Same track, no change
      }

      this.lastTrackId = videoId;

      const track = {
        videoId,
        title,
        artist,
        timestamp: Date.now()
      };

      this.currentTrack = track;

      // Notify background script
      chrome.runtime.sendMessage({
        action: 'trackChanged',
        track
      }).catch(err => {
        // Ignore errors if background script not ready
        console.debug('Could not send track change message:', err);
      });

    } catch (error) {
      console.error('Error detecting track:', error);
    }
  }

  /**
   * Get video ID from current page/player
   */
  getVideoId() {
    // Method 1: From URL
    const urlMatch = window.location.href.match(/[?&]v=([^&]+)/);
    if (urlMatch) {
      return urlMatch[1];
    }

    // Method 2: From player element
    const player = document.querySelector('ytmusic-player');
    if (player) {
      const videoId = player.getAttribute('video-id');
      if (videoId) {
        return videoId;
      }
    }

    // Method 3: From navigation endpoint
    try {
      const navEndpoint = document.querySelector('[navigation-endpoint]');
      if (navEndpoint) {
        const endpoint = navEndpoint.getAttribute('navigation-endpoint');
        if (endpoint) {
          const parsed = JSON.parse(endpoint);
          if (parsed?.watchEndpoint?.videoId) {
            return parsed.watchEndpoint.videoId;
          }
        }
      }
    } catch (e) {
      // Ignore parsing errors
    }

    return null;
  }

  /**
   * Add track to queue
   */
  async addToQueue(videoId) {
    try {
      // Method 1: Try to find and click the "Add to queue" button
      // This is a simplified approach - YouTube Music's UI may vary
      
      // First, navigate to the video
      const videoUrl = `https://music.youtube.com/watch?v=${videoId}`;
      
      // Try to find queue button in the current UI
      const queueButton = document.querySelector('[aria-label*="queue" i], [title*="queue" i]');
      
      if (queueButton) {
        queueButton.click();
        return { success: true };
      }

      // Method 2: Use YouTube Music's internal API if available
      // This would require intercepting network requests or using internal APIs
      // For now, we'll return a partial success and let the user know
      
      // Open video in new tab as fallback
      window.open(videoUrl, '_blank');
      
      return { success: true, method: 'opened_in_new_tab' };
    } catch (error) {
      console.error('Error adding to queue:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get current queue
   */
  getQueue() {
    try {
      // This is a simplified implementation
      // YouTube Music's queue structure may vary
      const queueItems = document.querySelectorAll('ytmusic-queue-item, [data-queue-item]');
      const queue = [];

      queueItems.forEach((item, index) => {
        const title = item.querySelector('.title')?.textContent?.trim();
        const artist = item.querySelector('.byline')?.textContent?.trim();
        const videoId = item.getAttribute('video-id') || 
                       item.querySelector('[video-id]')?.getAttribute('video-id');

        if (videoId) {
          queue.push({
            index,
            videoId,
            title,
            artist
          });
        }
      });

      return { queue };
    } catch (error) {
      console.error('Error getting queue:', error);
      return { queue: [] };
    }
  }

  /**
   * Setup message listener from background/popup
   */
  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      (async () => {
        try {
          switch (message.action) {
            case 'getCurrentTrack':
              sendResponse({ track: this.currentTrack });
              break;

            case 'addToQueue':
              const result = await this.addToQueue(message.videoId);
              sendResponse(result);
              break;

            case 'getQueue':
              const queueResult = this.getQueue();
              sendResponse(queueResult);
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
  }

  /**
   * Cleanup
   */
  stop() {
    if (this.observer) {
      this.observer.disconnect();
    }
    if (this.playbackInterval) {
      clearInterval(this.playbackInterval);
    }
  }
}

// Initialize observer when script loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const observer = new YouTubeMusicObserver();
    observer.start();
  });
} else {
  const observer = new YouTubeMusicObserver();
  observer.start();
}


/**
 * Popup UI Logic
 * Handles all interactions in the extension popup
 */

// UI Elements
const nowPlayingEl = document.getElementById('nowPlaying');
const recommendationsEl = document.getElementById('recommendations');
const settingsBtn = document.getElementById('settingsBtn');
const settingsSection = document.getElementById('settingsSection');
const settingsToggle = document.getElementById('settingsToggle');
const settingsContent = document.getElementById('settingsContent');
const refreshBtn = document.getElementById('refreshBtn');
const createBtn = document.getElementById('createBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');

// Settings elements
const languageCheckboxes = document.getElementById('languageCheckboxes');
const discoverySlider = document.getElementById('discoverySlider');
const discoveryValue = document.getElementById('discoveryValue');
const autoQueueEnabled = document.getElementById('autoQueueEnabled');
const autoQueueMode = document.getElementById('autoQueueMode');
const blacklistSlider = document.getElementById('blacklistSlider');
const blacklistValue = document.getElementById('blacklistValue');
const statusMessage = document.getElementById('statusMessage');

/**
 * Show status message
 */
function showStatus(message, type = 'info') {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
  statusMessage.style.display = 'block';

  setTimeout(() => {
    statusMessage.style.display = 'none';
  }, 3000);
}

/**
 * Load current track
 */
async function loadCurrentTrack() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getCurrentTrack' });
    const track = response?.track;

    if (!track) {
      nowPlayingEl.innerHTML = `
        <div class="empty-state">
          <p>No track playing. Start playing music on YouTube Music!</p>
        </div>
      `;
      return;
    }

    nowPlayingEl.innerHTML = `
      <div class="track-info">
        <div class="track-title">${escapeHtml(track.title)}</div>
        <div class="track-artist">${escapeHtml(track.artist)}</div>
      </div>
    `;
  } catch (error) {
    console.error('Error loading current track:', error);
    nowPlayingEl.innerHTML = `
      <div class="error-state">
        <p>Error loading track information</p>
      </div>
    `;
  }
}

/**
 * Load recommendations
 */
async function loadRecommendations() {
  try {
    recommendationsEl.innerHTML = '<div class="loading">Generating recommendations...</div>';

    const response = await chrome.runtime.sendMessage({ 
      action: 'getRecommendations',
      count: 5
    });

    const recommendations = response?.recommendations || [];

    if (recommendations.length === 0) {
      recommendationsEl.innerHTML = `
        <div class="empty-state">
          <p>No recommendations available. Try playing a track first!</p>
        </div>
      `;
      return;
    }

    recommendationsEl.innerHTML = recommendations.map(rec => `
      <div class="recommendation-card">
        <div class="recommendation-info">
          <div class="recommendation-title">${escapeHtml(rec.title)}</div>
          <div class="recommendation-artist">${escapeHtml(rec.artist)}</div>
          <div class="recommendation-meta">
            <span class="language-badge">${rec.language || 'Unknown'}</span>
            <span class="match-score">${Math.round(rec.score * 100)}% Match</span>
          </div>
          ${rec.matchReason ? `<div class="match-reason">${escapeHtml(rec.matchReason)}</div>` : ''}
        </div>
        <button class="add-button" data-video-id="${rec.videoId}" title="Add to Queue">
          ➕
        </button>
      </div>
    `).join('');

    // Add click handlers for add buttons
    document.querySelectorAll('.add-button').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const videoId = e.target.closest('.add-button').dataset.videoId;
        await addToQueue(videoId);
      });
    });

  } catch (error) {
    console.error('Error loading recommendations:', error);
    recommendationsEl.innerHTML = `
      <div class="error-state">
        <p>Error loading recommendations: ${error.message}</p>
      </div>
    `;
  }
}

/**
 * Add track to queue
 */
async function addToQueue(videoId) {
  try {
    showStatus('Adding to queue...', 'info');
    
    const response = await chrome.runtime.sendMessage({
      action: 'addToQueue',
      videoId
    });

    if (response?.success) {
      showStatus('✅ Added to queue!', 'success');
    } else {
      showStatus('❌ Failed to add to queue', 'error');
    }
  } catch (error) {
    console.error('Error adding to queue:', error);
    showStatus('❌ Error: ' + error.message, 'error');
  }
}

/**
 * Load settings
 */
async function loadSettings() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getPreferences' });
    const preferences = response?.preferences;

    if (!preferences) return;

    // Load language checkboxes
    const supportedLanguages = ['en', 'hi', 'es', 'fr', 'de', 'it', 'pt', 'ta', 'te', 'kn', 'ml', 'pa', 'ur', 'bn'];
    const languageNames = {
      en: 'English', hi: 'Hindi', es: 'Spanish', fr: 'French', de: 'German',
      it: 'Italian', pt: 'Portuguese', ta: 'Tamil', te: 'Telugu', kn: 'Kannada',
      ml: 'Malayalam', pa: 'Punjabi', ur: 'Urdu', bn: 'Bengali'
    };

    languageCheckboxes.innerHTML = supportedLanguages.map(lang => `
      <label class="checkbox-label">
        <input type="checkbox" class="language-checkbox" value="${lang}" 
               ${preferences.languages.enabled.includes(lang) ? 'checked' : ''}>
        ${languageNames[lang] || lang}
      </label>
    `).join('');

    // Load discovery slider
    discoverySlider.value = preferences.discovery.ratio || 80;
    discoveryValue.textContent = `${discoverySlider.value}%`;
    discoverySlider.addEventListener('input', (e) => {
      discoveryValue.textContent = `${e.target.value}%`;
    });

    // Load auto-queue settings
    autoQueueEnabled.checked = preferences.autoQueue.enabled || false;
    autoQueueMode.value = preferences.autoQueue.mode || 'manual';
    autoQueueMode.disabled = !autoQueueEnabled.checked;
    
    autoQueueEnabled.addEventListener('change', (e) => {
      autoQueueMode.disabled = !e.target.checked;
    });

    // Load blacklist slider
    blacklistSlider.value = preferences.blacklist.duration || 7;
    blacklistValue.textContent = `${blacklistSlider.value} days`;
    blacklistSlider.addEventListener('input', (e) => {
      blacklistValue.textContent = `${e.target.value} days`;
    });

  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

/**
 * Save settings
 */
async function saveSettings() {
  try {
    const enabledLanguages = Array.from(document.querySelectorAll('.language-checkbox:checked'))
      .map(cb => cb.value);

    const preferences = {
      languages: {
        enabled: enabledLanguages
      },
      discovery: {
        ratio: parseInt(discoverySlider.value)
      },
      autoQueue: {
        enabled: autoQueueEnabled.checked,
        mode: autoQueueMode.value
      },
      blacklist: {
        duration: parseInt(blacklistSlider.value)
      }
    };

    await chrome.runtime.sendMessage({
      action: 'updatePreferences',
      preferences
    });

    showStatus('✅ Settings saved!', 'success');
  } catch (error) {
    console.error('Error saving settings:', error);
    showStatus('❌ Error saving settings', 'error');
  }
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Initialize popup
 */
async function init() {
  // Load initial data
  await loadCurrentTrack();
  await loadRecommendations();
  await loadSettings();

  // Setup event listeners
  settingsToggle.addEventListener('click', () => {
    const isVisible = settingsContent.style.display !== 'none';
    settingsContent.style.display = isVisible ? 'none' : 'block';
    settingsToggle.textContent = isVisible ? '▼' : '▲';
  });

  refreshBtn.addEventListener('click', () => {
    loadRecommendations();
  });

  createBtn.addEventListener('click', () => {
    loadRecommendations();
  });

  saveSettingsBtn.addEventListener('click', () => {
    saveSettings();
  });

  // Refresh track every 5 seconds
  setInterval(() => {
    loadCurrentTrack();
  }, 5000);
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}


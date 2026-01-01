# Installation Guide

## Prerequisites

- Chrome Browser (version 88 or later)
- Active internet connection
- API keys for required services

## Step-by-Step Installation

### 1. Download/Clone the Extension

```bash
git clone <repository-url>
cd youtube-music-recommender
```

Or download and extract the ZIP file.

### 2. Configure API Keys

1. Open `config/api-config.js`
2. Replace placeholder values with your actual API keys:

```javascript
export const API_CONFIG = {
  youtube: {
    key: 'YOUR_ACTUAL_YOUTUBE_API_KEY',
    // ...
  },
  gemini: {
    key: 'YOUR_ACTUAL_GEMINI_API_KEY',
    // ...
  },
  lastfm: {
    key: 'YOUR_ACTUAL_LASTFM_API_KEY',
    // ...
  }
};
```

### 3. Get API Keys

#### YouTube Data API v3

1. Visit [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Navigate to "APIs & Services" > "Library"
4. Search for "YouTube Data API v3"
5. Click "Enable"
6. Go to "APIs & Services" > "Credentials"
7. Click "Create Credentials" > "API Key"
8. Copy the API key

#### Google Gemini API

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the API key

#### Last.fm API (Optional but Recommended)

1. Visit [Last.fm API](https://www.last.fm/api)
2. Click "Get an API account"
3. Fill in the application form
4. Copy the API key from your account page

### 4. Load Extension in Chrome

1. Open Chrome
2. Navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right)
4. Click "Load unpacked"
5. Select the `youtube-music-recommender` directory
6. The extension should appear in your extensions list

### 5. Verify Installation

1. Pin the extension to your toolbar (click the puzzle icon, then pin)
2. Navigate to [music.youtube.com](https://music.youtube.com)
3. Start playing a track
4. Click the extension icon
5. You should see the current track and recommendations

## Troubleshooting

### Extension Not Loading

- **Error**: "Manifest file is missing or unreadable"
  - **Solution**: Ensure you selected the correct directory containing `manifest.json`

- **Error**: "Service worker registration failed"
  - **Solution**: Check browser console for errors, ensure all files are present

### API Errors

- **Error**: "YouTube API quota exceeded"
  - **Solution**: Check your API quota in Google Cloud Console, wait for reset or upgrade plan

- **Error**: "Invalid API key"
  - **Solution**: Verify API keys are correctly set in `config/api-config.js`

### Track Detection Issues

- **Issue**: Extension not detecting current track
  - **Solution**: 
    - Refresh the YouTube Music page
    - Check that you're on `music.youtube.com`
    - Open browser console (F12) and check for errors

### Recommendations Not Generating

- **Issue**: No recommendations appearing
  - **Solution**:
    - Verify all API keys are configured
    - Check browser console for errors
    - Ensure you've played at least one track
    - Wait a few seconds for recommendations to generate

## Post-Installation

### First-Time Setup

1. Open the extension popup
2. Click the settings icon (⚙️)
3. Configure your preferences:
   - Select preferred languages
   - Adjust discovery ratio
   - Configure auto-queue settings
   - Set blacklist duration
4. Click "Save Settings"

### Testing the Extension

1. Play a track on YouTube Music
2. Open the extension popup
3. Verify current track is displayed
4. Wait for recommendations to generate
5. Try adding a recommendation to queue
6. Verify it appears in your YouTube Music queue

## Updating the Extension

1. Download the latest version
2. Replace old files with new ones
3. Go to `chrome://extensions/`
4. Click the refresh icon on the extension card
5. Your settings and preferences will be preserved

## Uninstallation

1. Go to `chrome://extensions/`
2. Find "Resonance YT" extension
3. Click "Remove"
4. Confirm removal

Note: This will delete all stored preferences and history.

## Support

If you encounter issues during installation:

1. Check the browser console for errors
2. Verify all API keys are correct
3. Ensure you're using a supported Chrome version
4. Review the troubleshooting section above
5. Open an issue on the repository with error details


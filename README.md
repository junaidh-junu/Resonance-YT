# Resonance YT - Smart YouTube Music Recommendations

A Chrome Extension that breaks YouTube Music's filter bubble with AI-powered, cross-language, mood-aware music recommendations.

## Features

- **AI-Powered Recommendations**: Uses Google Gemini API for semantic understanding and similarity scoring
- **Cross-Language Discovery**: Introduces users to music in different languages
- **Mood-Aware Matching**: Matches recommendations to current listening vibe
- **Intelligent Blacklist**: Prevents repetitive recommendations with configurable expiry
- **Multi-Source Intelligence**: Combines YouTube Data API, Last.fm, and Deezer for rich metadata
- **Auto-Queue Integration**: Automatically adds recommendations to YouTube Music queue

## Installation

### Prerequisites

1. **Chrome Browser** (version 88 or later)
2. **API Keys** (see Configuration section)

### Setup

1. Clone or download this repository
2. Obtain API keys for:
   - YouTube Data API v3
   - Google Gemini API
   - Last.fm API (optional but recommended)
3. Configure API keys (see Configuration section)
4. Load the extension in Chrome:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the project directory

## Configuration

### API Keys Setup

1. Copy the API configuration template:
   ```bash
   cp config/api-config.js config/api-config.js
   ```

2. Edit `config/api-config.js` and add your API keys:

   ```javascript
   export const API_CONFIG = {
     youtube: {
       key: 'YOUR_YOUTUBE_API_KEY_HERE',
       // ...
     },
     gemini: {
       key: 'YOUR_GEMINI_API_KEY_HERE',
       // ...
     },
     lastfm: {
       key: 'YOUR_LASTFM_API_KEY_HERE',
       // ...
     }
   };
   ```

### Getting API Keys

#### YouTube Data API v3
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable "YouTube Data API v3"
4. Create credentials (API Key)
5. Copy the API key

#### Google Gemini API
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the API key

#### Last.fm API
1. Go to [Last.fm API](https://www.last.fm/api)
2. Register an application
3. Get your API key
4. Copy the API key

## Usage

1. **Open YouTube Music**: Navigate to [music.youtube.com](https://music.youtube.com)
2. **Start Playing Music**: Play any track
3. **Open Extension**: Click the extension icon in Chrome toolbar
4. **View Recommendations**: See AI-powered recommendations in the popup
5. **Add to Queue**: Click the ➕ button to add recommendations to your queue
6. **Configure Settings**: Click ⚙️ to adjust preferences

## Settings

- **Languages**: Select which languages to include in recommendations
- **Discovery Ratio**: Balance between familiar (0%) and novel (100%) recommendations
- **Auto-Queue**: Enable automatic queue management
- **Blacklist Duration**: How long to avoid repeated tracks (1-30 days)

## Architecture

The extension follows a three-layer architecture:

- **Content Script Layer**: Monitors YouTube Music playback
- **Background Service Worker**: Orchestrates API calls and recommendation engine
- **Popup UI Layer**: User interface for settings and recommendations

## Development

### Project Structure

```
youtube-music-recommender/
├── manifest.json              # Extension configuration
├── background.js              # Service worker
├── content-script.js          # YouTube Music interaction
├── popup.html/js/css          # Popup UI
├── lib/
│   ├── api/                   # API clients
│   ├── core/                  # Core functionality
│   └── utils/                 # Utility functions
├── config/                    # Configuration files
└── icons/                     # Extension icons
```

### Key Components

- **Recommendation Engine**: Generates smart recommendations using AI
- **Blacklist Manager**: Prevents repetitive recommendations
- **Queue Manager**: Manages YouTube Music queue
- **Cross-Language Engine**: Implements language discovery algorithms
- **Analytics Tracker**: Tracks recommendation performance

## Troubleshooting

### Extension not detecting tracks
- Ensure you're on `music.youtube.com`
- Refresh the page after installing the extension
- Check browser console for errors

### Recommendations not generating
- Verify API keys are correctly configured
- Check API quota limits
- Review browser console for error messages

### Queue addition not working
- YouTube Music UI may have changed
- Try manually adding tracks as a workaround
- Check content script console for errors

## Limitations

- Requires active YouTube Music tab
- API rate limits may affect recommendation generation speed
- Queue manipulation depends on YouTube Music's DOM structure
- Some features require valid API keys

## Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Privacy

- The extension only accesses YouTube Music data
- API calls are made to external services (YouTube, Gemini, Last.fm, Deezer)
- No user data is stored externally
- All preferences and history are stored locally in Chrome

## Support

For issues, questions, or feature requests, please open an issue on the repository.

## Acknowledgments

- YouTube Data API v3
- Google Gemini API
- Last.fm Web Services
- Deezer Public API


# Quick Start Guide

## Setup in 5 Minutes

### 1. Configure API Keys (2 minutes)

Edit `config/api-config.js` and add your API keys:

```javascript
youtube: { key: 'YOUR_KEY' },
gemini: { key: 'YOUR_KEY' },
lastfm: { key: 'YOUR_KEY' }
```

**Get API Keys:**

- YouTube: https://console.cloud.google.com/ → Enable YouTube Data API v3
- Gemini: https://makersuite.google.com/app/apikey
- Last.fm: https://www.last.fm/api (optional)

### 2. Create Icons (1 minute)

Create three icon files in the `icons/` folder:

- `icon16.png` (16x16)
- `icon48.png` (48x48)
- `icon128.png` (128x128)

You can use any image editor or online icon generator. Simple colored squares work for testing.

### 3. Load Extension (1 minute)

1. Open Chrome → `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select this directory

### 4. Test (1 minute)

1. Go to https://music.youtube.com
2. Play a track
3. Click the extension icon
4. See recommendations!

## Troubleshooting

**No recommendations?**

- Check API keys are set
- Open browser console (F12) for errors
- Wait a few seconds for generation

**Track not detected?**

- Refresh YouTube Music page
- Ensure you're on music.youtube.com
- Check content script is loaded

**API errors?**

- Verify API keys are correct
- Check quota limits in API dashboards
- Review error messages in console

## Next Steps

- Configure settings (languages, discovery ratio)
- Try adding recommendations to queue
- Explore cross-language discovery
- Check analytics in settings

For detailed documentation, see:

- [README.md](README.md) - Full documentation
- [docs/INSTALLATION.md](docs/INSTALLATION.md) - Detailed installation
- [docs/API.md](docs/API.md) - API documentation

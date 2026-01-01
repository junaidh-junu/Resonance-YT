# API Documentation

## Overview

This extension integrates with multiple APIs to provide rich music metadata and AI-powered recommendations.

## API Clients

### YouTube Data API v3

**Base URL**: `https://www.googleapis.com/youtube/v3`

**Authentication**: API Key (query parameter)

**Endpoints Used**:
- `GET /videos` - Get video details
- `GET /search` - Search for videos
- `GET /channels` - Get channel information

**Rate Limits**: 10,000 units/day (free tier)

**Client**: `lib/api/youtube-api.js`

**Functions**:
- `getVideoDetails(videoId)` - Get detailed video information
- `searchMusicVideos(query, maxResults)` - Search for music videos
- `getChannelInfo(channelId)` - Get channel details

### Google Gemini API

**Base URL**: `https://generativelanguage.googleapis.com/v1beta`

**Authentication**: API Key (query parameter)

**Models Used**:
- `gemini-embedding-001` - For generating embeddings
- `gemini-2.5-flash` - For text analysis

**Rate Limits**: 
- Embeddings: 1,500 requests/day (free tier)
- Generation: 1,000 requests/day (free tier)

**Client**: `lib/api/gemini-api.js`

**Functions**:
- `generateEmbedding(text)` - Generate embedding vector for text
- `generateTrackEmbedding(trackMetadata)` - Generate embedding for track
- `analyzeTrack(trackMetadata)` - Analyze mood, language, genre
- `calculateSimilarity(embedding1, embedding2)` - Calculate cosine similarity

### Last.fm API

**Base URL**: `http://ws.audioscrobbler.com/2.0`

**Authentication**: API Key (query parameter)

**Rate Limits**: 5 requests/second

**Client**: `lib/api/lastfm-api.js`

**Functions**:
- `getSimilarTracks(track, artist, limit)` - Get similar tracks
- `getTrackTags(track, artist)` - Get track tags
- `getTrackInfo(track, artist)` - Get track information
- `getArtistInfo(artist)` - Get artist information
- `searchTracks(query, limit)` - Search for tracks

### Deezer API

**Base URL**: `https://api.deezer.com`

**Authentication**: None required (public API)

**Rate Limits**: 50 requests/5 seconds per IP

**Client**: `lib/api/deezer-api.js`

**Functions**:
- `searchTracks(query, limit)` - Search for tracks
- `getArtistInfo(artistId)` - Get artist information
- `getRelatedArtists(artistId)` - Get related artists
- `getArtistTopTracks(artistId, limit)` - Get artist's top tracks
- `searchArtist(artistName)` - Search for artist by name

## Error Handling

All API clients implement:
- Automatic retry with exponential backoff
- Rate limiting to prevent quota exhaustion
- Caching to reduce API calls
- Graceful degradation on failures

## Caching Strategy

- **YouTube API**: 1 hour cache duration
- **Gemini API**: 24 hours cache duration (embeddings)
- **Last.fm API**: 24 hours cache duration
- **Deezer API**: 24 hours cache duration

## Rate Limiting

The extension uses a rate limiter (`lib/utils/rate-limiter.js`) to manage API calls:

- **YouTube**: 100 requests/second
- **Gemini**: 60 requests/minute
- **Last.fm**: 5 requests/second
- **Deezer**: 10 requests/second

## Best Practices

1. **Cache Aggressively**: Most metadata doesn't change frequently
2. **Batch Requests**: Combine multiple API calls when possible
3. **Handle Failures Gracefully**: Always have fallback mechanisms
4. **Respect Rate Limits**: Use rate limiter for all API calls
5. **Monitor Quotas**: Track API usage to avoid exceeding limits


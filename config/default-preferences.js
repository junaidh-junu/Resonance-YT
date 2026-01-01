/**
 * Default User Preferences
 * These are the default settings applied when the extension is first installed
 */

export const DEFAULT_PREFERENCES = {
  // Language preferences
  languages: {
    primary: ['en'], // English by default
    secondary: [],
    enabled: ['en'], // Languages to include in recommendations
    diversityWeight: 0.1 // Weight for language diversity in scoring
  },
  
  // Discovery settings
  discovery: {
    ratio: 80, // 0-100%: Balance between familiar (0) and novel (100)
    noveltyWeight: 0.2, // Weight for novelty bonus in scoring
    moodSensitivity: 0.7 // 0-1: How strictly to match current mood
  },
  
  // Auto-queue settings
  autoQueue: {
    enabled: false, // Start with manual mode
    mode: 'manual', // 'manual', 'semi-auto', 'full-auto'
    injectAtSeconds: 30, // Inject recommendation when track has 30s remaining
    maxQueueSize: 5 // Maximum recommendations to add at once
  },
  
  // Blacklist settings
  blacklist: {
    duration: 7, // Days to keep tracks in blacklist
    enabled: true,
    graduatedScoring: true // Recently played = lower score, not complete exclusion
  },
  
  // Recommendation settings
  recommendations: {
    count: 5, // Default number of recommendations to show
    minScore: 0.5, // Minimum similarity score (0-1)
    refreshOnTrackChange: true, // Auto-refresh when track changes
    showMatchScores: true // Display match percentages in UI
  },
  
  // Analytics
  analytics: {
    enabled: true,
    trackAcceptance: true,
    trackSkips: true,
    trackLanguageDistribution: true
  }
};


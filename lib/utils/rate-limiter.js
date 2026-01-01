/**
 * Rate Limiter Utility
 * Manages API rate limiting to prevent quota exhaustion
 */

class RateLimiter {
  constructor() {
    this.queues = new Map();
    this.requestCounts = new Map();
    this.resetTimers = new Map();
  }

  /**
   * Create or get a rate limiter for a specific API
   * @param {string} apiName - Name of the API (e.g., 'youtube', 'gemini')
   * @param {number} maxRequests - Maximum requests allowed
   * @param {number} windowMs - Time window in milliseconds
   * @returns {RateLimiter} This instance for chaining
   */
  configure(apiName, maxRequests, windowMs) {
    this.queues.set(apiName, {
      maxRequests,
      windowMs,
      requests: [],
      waiting: []
    });
    return this;
  }

  /**
   * Check if a request can be made immediately
   * @param {string} apiName - Name of the API
   * @returns {boolean} True if request can be made immediately
   */
  canMakeRequest(apiName) {
    const queue = this.queues.get(apiName);
    if (!queue) return true; // No limit configured

    const now = Date.now();
    // Remove requests outside the time window
    queue.requests = queue.requests.filter(
      timestamp => now - timestamp < queue.windowMs
    );

    return queue.requests.length < queue.maxRequests;
  }

  /**
   * Wait until a request can be made
   * @param {string} apiName - Name of the API
   * @returns {Promise<void>}
   */
  async waitForAvailability(apiName) {
    const queue = this.queues.get(apiName);
    if (!queue || this.canMakeRequest(apiName)) {
      return;
    }

    // Calculate when the oldest request will expire
    const oldestRequest = queue.requests[0];
    const waitTime = queue.windowMs - (Date.now() - oldestRequest) + 100; // Add 100ms buffer

    return new Promise(resolve => {
      setTimeout(resolve, Math.max(0, waitTime));
    });
  }

  /**
   * Record that a request was made
   * @param {string} apiName - Name of the API
   */
  recordRequest(apiName) {
    const queue = this.queues.get(apiName);
    if (!queue) return;

    const now = Date.now();
    queue.requests.push(now);
    
    // Clean up old requests
    queue.requests = queue.requests.filter(
      timestamp => now - timestamp < queue.windowMs
    );
  }

  /**
   * Execute a function with rate limiting
   * @param {string} apiName - Name of the API
   * @param {Function} fn - Function to execute
   * @returns {Promise<*>} Result of the function
   */
  async execute(apiName, fn) {
    await this.waitForAvailability(apiName);
    this.recordRequest(apiName);
    return await fn();
  }

  /**
   * Get current request count for an API
   * @param {string} apiName - Name of the API
   * @returns {number} Current request count in the window
   */
  getRequestCount(apiName) {
    const queue = this.queues.get(apiName);
    if (!queue) return 0;

    const now = Date.now();
    queue.requests = queue.requests.filter(
      timestamp => now - timestamp < queue.windowMs
    );

    return queue.requests.length;
  }
}

// Singleton instance
export const rateLimiter = new RateLimiter();

// Configure default rate limits
rateLimiter
  .configure('youtube', 100, 1000) // 100 requests per second
  .configure('gemini', 60, 60000) // 60 requests per minute
  .configure('lastfm', 5, 1000) // 5 requests per second
  .configure('deezer', 10, 1000); // 10 requests per second


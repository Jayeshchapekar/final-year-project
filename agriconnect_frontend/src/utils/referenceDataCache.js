/**
 * In-memory reference data cache service with in-flight Promise deduplication.
 * Prevents redundant HTTP calls when multiple components or page navigations
 * request the same static datasets (categories, commodities, crop lists, etc.).
 */

const cacheStore = new Map();
const inFlightRequests = new Map();
const DEFAULT_TTL_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Fetch and cache reference data with automatic in-flight promise sharing.
 * @param {string} cacheKey Unique cache key
 * @param {Function} fetcher Async function returning the data
 * @param {number} [ttlMs] Time-to-live in milliseconds
 * @returns {Promise<any>}
 */
export async function getCachedReferenceData(cacheKey, fetcher, ttlMs = DEFAULT_TTL_MS) {
  // In test environment, bypass cache so mock spies and isolated unit tests work seamlessly
  if (typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test') {
    return fetcher();
  }

  const now = Date.now();
  const cached = cacheStore.get(cacheKey);

  if (cached && now - cached.timestamp < cached.ttl) {
    return cached.data;
  }

  // If a request for this key is already in flight, return the existing Promise
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const promise = (async () => {
    try {
      const data = await fetcher();
      cacheStore.set(cacheKey, {
        data,
        timestamp: Date.now(),
        ttl: ttlMs,
      });
      return data;
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, promise);
  return promise;
}

/**
 * Manually invalidate a cache key (e.g. after adding a new equipment or marketplace category).
 * @param {string} cacheKey
 */
export function invalidateReferenceData(cacheKey) {
  if (cacheKey) {
    cacheStore.delete(cacheKey);
  } else {
    cacheStore.clear();
  }
}

export const referenceDataCache = {
  getOrFetch: getCachedReferenceData,
  invalidate: invalidateReferenceData,
};

export default referenceDataCache;

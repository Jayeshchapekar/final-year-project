/**
 * React DevTools Profiler callback utility.
 * Records render phase, actual duration, and cumulative commit counts.
 */

const profilerMetrics = new Map();

/**
 * onRender callback for <React.Profiler id="..." onRender={onProfilerRender}>
 */
export function onProfilerRender(
  id, // the "id" prop of the Profiler tree that has just committed
  phase, // either "mount" (if the tree just mounted) or "update" (if it re-rendered)
  actualDuration, // time spent rendering the committed update
  baseDuration, // estimated time to render the entire subtree without memoization
  startTime, // when React began rendering this update
  commitTime // when React committed this update
) {
  const current = profilerMetrics.get(id) || {
    mountCount: 0,
    updateCount: 0,
    totalDurationMs: 0,
    lastDurationMs: 0,
  };

  if (phase === 'mount') {
    current.mountCount += 1;
  } else {
    current.updateCount += 1;
  }

  current.totalDurationMs += actualDuration;
  current.lastDurationMs = actualDuration;
  profilerMetrics.set(id, current);

  if (import.meta.env?.DEV) {
    // Only log in development mode if explicitly enabled
    if (window.__AGRI_DEBUG_PROFILER__) {
      console.debug(
        `[Profiler: ${id}] Phase: ${phase} | Duration: ${actualDuration.toFixed(2)}ms (Base: ${baseDuration.toFixed(2)}ms) | Commits: ${current.mountCount + current.updateCount}`
      );
    }
  }
}

/**
 * Get snapshot of all collected profiler metrics.
 * @returns {Record<string, any>}
 */
export function getProfilerMetricsSnapshot() {
  const result = {};
  profilerMetrics.forEach((val, key) => {
    result[key] = { ...val };
  });
  return result;
}

/**
 * Reset all metrics counters.
 */
export function resetProfilerMetrics() {
  profilerMetrics.clear();
}

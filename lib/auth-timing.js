// Log durations only. Never include request data, credentials or session IDs.
export function authTiming(operation) {
  const start = performance.now();
  let previous = start;
  const durations = {};
  return {
    mark(stage) {
      const now = performance.now();
      durations[stage] = Math.round(now - previous);
      previous = now;
    },
    finish(stage) {
      const totalMs = Math.round(performance.now() - start);
      if (totalMs >= 1000) {
        console.info('[travel-auth-slow]', JSON.stringify({ operation, stage, totalMs, durations }));
      }
    },
  };
}

// Test scenarios configuration

export const scenarios = {
  // Spike test scenario
  spike: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '10s', target: 100 }, // Spike to 100 users
      { duration: '1m', target: 100 },   // Stay at 100 users
      { duration: '10s', target: 1400 }, // Spike to 1400 users
      { duration: '1m', target: 1400 },  // Stay at 1400 users
      { duration: '10s', target: 0 },    // Ramp down
    ],
    gracefulRampDown: '30s',
  },

  // Load test scenario
  load: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '30s', target: 10 },
      { duration: '1m', target: 10 },
      { duration: '30s', target: 20 },
      { duration: '1m', target: 20 },
      { duration: '30s', target: 0 },
    ],
  },

  // Stress test scenario
  stress: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '30s', target: 50 },
      { duration: '1m', target: 50 },
      { duration: '30s', target: 100 },
      { duration: '1m', target: 100 },
      { duration: '30s', target: 150 },
      { duration: '1m', target: 150 },
      { duration: '30s', target: 0 },
    ],
  },

  // Soak test scenario (long duration)
  soak: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '5m', target: 10 },
      { duration: '30m', target: 10 }, // Run for 30 minutes
      { duration: '5m', target: 0 },
    ],
  },
};


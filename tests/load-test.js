import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

// Base URL
const BASE_URL = 'https://prod-usaflag-player-portal.azurewebsites.net';

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 10 },  // Ramp up to 10 users
    { duration: '1m', target: 10 },   // Stay at 10 users
    { duration: '30s', target: 20 },  // Ramp up to 20 users
    { duration: '1m', target: 20 },   // Stay at 20 users
    { duration: '30s', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    http_req_failed: ['rate<0.01'],   // Error rate must be less than 1%
    errors: ['rate<0.1'],              // Custom error rate threshold
  },
};

// Setup function - runs once before the test
export function setup() {
  // You can perform setup operations here, like authentication
  // and returning data that will be passed to the default function
  return {
    // Add any setup data here
    timestamp: new Date().toISOString(),
  };
}

// Main test function - runs for each VU (Virtual User)
export default function (data) {
  // Example: Health check or base endpoint
  let response = http.get(`${BASE_URL}/`);
  
  // Check if the request was successful
  const checkResult = check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
  });

  // Record errors
  errorRate.add(!checkResult);

  // Add endpoints here as they are provided
  // Example:
  // const apiResponse = http.post(`${BASE_URL}/api/endpoint`, JSON.stringify(payload), {
  //   headers: { 'Content-Type': 'application/json' },
  // });

  // Think time between requests (simulates user behavior)
  sleep(1);
}

// Teardown function - runs once after the test
export function teardown(data) {
  // Cleanup operations can go here
  console.log('Test completed');
}


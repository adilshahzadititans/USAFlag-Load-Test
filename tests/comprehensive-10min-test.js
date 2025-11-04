import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { TEST_EMAILS, PASSWORD } from '../data/emails.js';

// Custom metrics for detailed tracking
const loginErrorRate = new Rate('login_errors');
const profileErrorRate = new Rate('profile_errors');

const BASE_URL = 'https://prod-auth-service.azurewebsites.net';

// Comprehensive 10-minute test with Load, Stress, and Spike scenarios
export const options = {
  stages: [
    // PHASE 1: LOAD TEST - Gradual ramp-up
    { duration: '2m', target: 50 },   // Ramp to 50 users over 2 minutes
    
    // PHASE 2: STRESS TEST - Increase load gradually  
    { duration: '2m', target: 100 },  // Ramp to 100 users over 2 minutes
    { duration: '1m', target: 100 },  // Stay at 100 users for 1 minute
    
    // PHASE 3: SPIKE TEST - Sudden spike
    { duration: '1m', target: 200 },  // SPIKE: Jump to 200 users over 1 minute
    { duration: '2m', target: 200 },  // Stay at spike level for 2 minutes
    { duration: '30s', target: 50 },  // Drop back to normal
    
    // PHASE 4: RECOVERY TEST - Gradual ramp-down
    { duration: '1m', target: 50 },   // Stay at 50
    { duration: '30s', target: 0 },   // Ramp down to 0
  ],
  thresholds: {
    // Overall HTTP performance
    http_req_duration: ['p(95)<3000', 'p(99)<8000'], // 95% under 3s, 99% under 8s
    http_req_failed: ['rate<0.15'], // Less than 15% failures (allows for rate limiting)
    
    // Custom metrics
    login_errors: ['rate<0.10'],
    profile_errors: ['rate<0.15'],
    
    // Iteration performance
    iteration_duration: ['p(95)<8000'],
  },
};

export default function () {
  const email = TEST_EMAILS[Math.floor(Math.random() * TEST_EMAILS.length)];
  
  // ==========================================
  // TEST STEP 1: LOGIN AND AUTHENTICATION
  // ==========================================
  const loginRes = http.post(`${BASE_URL}/api/v1/token/access-token`, JSON.stringify({
    emailAddress: email,
    password: PASSWORD,
  }), {
    headers: { 
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    tags: { 
      name: 'Authentication',
      endpoint: '/api/v1/token/access-token',
      phase: 'login'
    },
  });

  const loginChecks = check(loginRes, {
    '✓ Login Status 200': (r) => r.status === 200,
    '✓ Login Response Time < 2s': (r) => r.timings.duration < 2000,
    '✓ Login Has Response Body': (r) => r.body && r.body.length > 0,
  });

  loginErrorRate.add(!loginChecks);

  // Extract access token from response
  let token;
  let tokenExtracted = false;
  try {
    const jsonResponse = loginRes.json();
    token = jsonResponse.response?.accessToken;
    tokenExtracted = token !== undefined && token !== null;
  } catch (e) {
    // Token extraction failed - will be caught by check
  }

  check(loginRes, {
    '✓ Token Successfully Extracted': () => tokenExtracted,
  });

  // ==========================================
  // TEST STEP 2: PROTECTED PROFILE API
  // ==========================================
  if (token) {
    const profileRes = http.get(`${BASE_URL}/api/v1/profile/get-profile`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      tags: { 
        name: 'Profile',
        endpoint: '/api/v1/profile/get-profile',
        phase: 'profile'
      },
    });

    const profileChecks = check(profileRes, {
      '✓ Profile Status 200': (r) => r.status === 200,
      '✓ Profile Response Time < 2s': (r) => r.timings.duration < 2000,
      '✓ Profile Has User Data': (r) => {
        try {
          const data = r.json();
          return data.response && data.response.userId;
        } catch (e) {
          return false;
        }
      },
    });

    profileErrorRate.add(!profileChecks);
  }

  // Random think time (simulates real user behavior)
  sleep(Math.random() * 3 + 1); // 1-4 seconds
}

// Generate HTML report after test completes
export function handleSummary(data) {
  return {
    'load-test-report.html': htmlReport(data),
  };
}


import http from 'k6/http';
import { check, sleep } from 'k6';
import { TEST_EMAILS, PASSWORD } from '../data/emails.js';

export const options = {
  stages: [
    { duration: '30s', target: 100 },   // Ramp up to 100 users
    { duration: '1m', target: 100 },    // Stay at 100 users
    { duration: '30s', target: 300 },   // Ramp up to 300 users
    { duration: '1m', target: 300 },    // Stay at 300 users
    { duration: '30s', target: 500 },   // Ramp up to 500 users (your 400 accounts + margin)
    { duration: '2m', target: 500 },    // Stay at 500 users
    { duration: '30s', target: 0 },     // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'],  // 95% of requests under 1 second
    http_req_failed: ['rate<0.05'],     // Less than 5% errors
  },
};

const BASE_URL = 'https://prod-auth-service.azurewebsites.net';

export default function () {
  // Randomly select an email (realistic load simulation)
  const email = TEST_EMAILS[Math.floor(Math.random() * TEST_EMAILS.length)];
  
  // Step 1: Login and get access token
  const loginRes = http.post(`${BASE_URL}/api/v1/token/access-token`, JSON.stringify({
    emailAddress: email,
    password: PASSWORD,
  }), {
    headers: { 
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  check(loginRes, {
    'login status is 200': (r) => r.status === 200,
  });

  // Extract access token
  let token;
  try {
    const jsonResponse = loginRes.json();
    token = jsonResponse.response?.accessToken;
  } catch (e) {
    // Token extraction failed
  }

  check(loginRes, {
    'login success with token': () => token !== undefined && token !== null,
  });

  // Step 2: Use token for protected API call
  if (token) {
    const profileRes = http.get(`${BASE_URL}/api/v1/profile/get-profile`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    check(profileRes, {
      'profile status 200': (r) => r.status === 200,
    });
  }

  // Random think time between requests (simulates user behavior)
  sleep(Math.random() * 3 + 1); // 1-4 seconds
}


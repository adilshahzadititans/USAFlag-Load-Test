import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Counter, Trend } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { TEST_EMAILS, PASSWORD } from '../data/emails.js';

// Custom metrics aligned to the requested report
const loginErrorRate = new Rate('login_errors');
const profileErrorRate = new Rate('profile_errors');
const totalLogins = new Counter('total_logins');
const totalProfiles = new Counter('total_profiles');
const tokenExtractionFailures = new Counter('token_extraction_failures');
const loginSuccessCount = new Counter('login_success');
const loginFailureCount = new Counter('login_failure');
const profileSuccessCount = new Counter('profile_success');
const profileFailureCount = new Counter('profile_failure');

// Additional trends for detailed report explanations
const responseTimeTrend = new Trend('response_time_ms');
const throughputTrend = new Trend('throughput_req_per_s');

const BASE_URL = 'https://prod-auth-service.azurewebsites.net';

// 3-hour full-spectrum test implementing the six phases requested
// Total duration: 180 minutes (3 hours)
export const options = {
  stages: [
    // 1. Ramp-Up Phase (10 minutes): 0 -> 10,000 VUs (≈1,000 VUs per minute)
    { duration: '1m', target: 1000 },
    { duration: '1m', target: 2000 },
    { duration: '1m', target: 3000 },
    { duration: '1m', target: 4000 },
    { duration: '1m', target: 5000 },
    { duration: '1m', target: 6000 },
    { duration: '1m', target: 7000 },
    { duration: '1m', target: 8000 },
    { duration: '1m', target: 9000 },
    { duration: '1m', target: 10000 },

    // 2. Load Testing Phase (60 minutes): steady 10k→12k
    { duration: '30m', target: 10000 }, // steady state at 10,000
    { duration: '30m', target: 12000 }, // steady state at 12,000

    // 3. Stress Testing Phase (30 minutes): 12,000 -> 15,000
    { duration: '30m', target: 15000 },

    // 4. Spike Testing Phase (10 minutes): sudden jump to 18,000
    { duration: '2m', target: 18000 }, // fast spike
    { duration: '8m', target: 18000 }, // hold spike

    // 5. Endurance Testing Phase (60 minutes): sustained 10,000
    { duration: '1m', target: 10000 },
    { duration: '59m', target: 10000 },

    // 6. Ramp-Down Phase (10 minutes): 10,000 -> 0
    { duration: '10m', target: 0 },
  ],
  thresholds: {
    // Overall performance thresholds (relaxed for long-duration & high VUs)
    http_req_duration: ['p(95)<8000', 'p(99)<15000'],
    http_req_failed: ['rate<0.25'],

    // Custom error rates
    login_errors: ['rate<0.20'],
    profile_errors: ['rate<0.20'],

    // Iteration performance
    iteration_duration: ['p(95)<20000'],
  },
};

export default function () {
  // Allow forcing a specific email via env for quick smoke runs
  // Usage: -e EMAIL_INDEX=0  or  -e EMAIL="user@example.com"
  let email;
  if (__ENV.EMAIL && __ENV.EMAIL.trim().length > 0) {
    email = __ENV.EMAIL.trim();
  } else if (__ENV.EMAIL_INDEX !== undefined) {
    const idx = Math.max(0, Math.min(TEST_EMAILS.length - 1, parseInt(__ENV.EMAIL_INDEX, 10)));
    email = isNaN(idx) ? TEST_EMAILS[0] : TEST_EMAILS[idx];
  } else {
    email = TEST_EMAILS[Math.floor(Math.random() * TEST_EMAILS.length)];
  }

  group('Authentication Flow', function () {
    // Step 1: Login to get access token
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
        phase: 'login',
        method: 'POST',
      },
    });

    responseTimeTrend.add(loginRes.timings.duration);
    totalLogins.add(1);

    const loginChecks = check(loginRes, {
      '✓ Login Status 200': (r) => r.status === 200,
      '✓ Login Response Time < 3s': (r) => r.timings.duration < 3000,
      '✓ Login Has Response Body': (r) => r.body && r.body.length > 0,
      '✓ Login Response Content-Type JSON': (r) => (r.headers['Content-Type'] || '').includes('application/json'),
    });

    loginErrorRate.add(!loginChecks);

    if (loginRes.status === 200) {
      console.log(`✓ LOGIN SUCCESS - Status: 200, Email: ${email}, Response Time: ${loginRes.timings.duration.toFixed(0)}ms`);
      loginSuccessCount.add(1);
    } else {
      console.log(`✗ LOGIN FAILED - Status: ${loginRes.status}, Email: ${email}, Response: ${loginRes.body.substring(0, 100)}`);
      loginFailureCount.add(1);
    }

    // Extract access token
    let token;
    let tokenExtracted = false;
    try {
      const jsonResponse = loginRes.json();
      token = jsonResponse.response?.accessToken;
      tokenExtracted = token !== undefined && token !== null;
      if (!tokenExtracted) tokenExtractionFailures.add(1);
    } catch (e) {
      tokenExtractionFailures.add(1);
    }

    check(loginRes, { '✓ Token Extracted Successfully': () => tokenExtracted });

    // Step 2: Protected API call with token
    if (token) {
      const profileRes = http.get(`${BASE_URL}/api/v1/profile/get-profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        tags: {
          name: 'Profile',
          endpoint: '/api/v1/profile/get-profile',
          phase: 'profile',
          method: 'GET',
        },
      });

      responseTimeTrend.add(profileRes.timings.duration);
      totalProfiles.add(1);

      const profileChecks = check(profileRes, {
        '✓ Profile Status 200': (r) => r.status === 200,
        '✓ Profile Response Time < 3s': (r) => r.timings.duration < 3000,
        '✓ Profile Has Response Body': (r) => r.body && r.body.length > 0,
        '✓ Profile Response Content-Type JSON': (r) => (r.headers['Content-Type'] || '').includes('application/json'),
      });

      profileErrorRate.add(!profileChecks);
      if (profileRes.status === 200) {
        console.log(`✓ PROFILE SUCCESS - Status: 200, Response Time: ${profileRes.timings.duration.toFixed(0)}ms`);
        profileSuccessCount.add(1);
      } else {
        console.log(`✗ PROFILE FAILED - Status: ${profileRes.status}, Response: ${profileRes.body.substring(0, 100)}`);
        profileFailureCount.add(1);
      }
    }
  });

  // Simulated user think time: 1–4s
  sleep(Math.random() * 3 + 1);
}

// Rich HTML summary file plus stdout summary
export function handleSummary(data) {
  // Throughput approximation (requests per second) from iterations
  try {
    const iters = data.metrics.iterations?.count || 0;
    const durationSeconds = (data.state?.testRunDurationMs || 0) / 1000 || 1;
    throughputTrend.add(iters / durationSeconds);
  } catch (_) {}

  const lines = [];
  lines.push('Summary (full-spectrum-3hour):');
  lines.push(`  Login:   success=${data.metrics.login_success?.count || 0}, failed=${data.metrics.login_failure?.count || 0}`);
  lines.push(`  Profile: success=${data.metrics.profile_success?.count || 0}, failed=${data.metrics.profile_failure?.count || 0}`);
  lines.push(`  http_req_failed: rate=${(data.metrics.http_req_failed?.rate || 0).toFixed(4)}`);

  return {
    'full-spectrum-3hour-test.html': htmlReport(data),
    stdout: lines.join('\n') + '\n',
  };
}



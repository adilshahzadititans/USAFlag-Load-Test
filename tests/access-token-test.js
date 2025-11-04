import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import { TEST_EMAILS, PASSWORD } from '../data/emails.js';

export const options = {
  vus: 1,
  duration: '2s',
};

const BASE_URL = 'https://prod-auth-service.azurewebsites.net';

// Counters for summary
const loginSuccessCount = new Counter('login_success');
const loginFailureCount = new Counter('login_failure');
const profileSuccessCount = new Counter('profile_success');
const profileFailureCount = new Counter('profile_failure');

export default function () {
  // Use a single fixed email for this smoke check
  const email = TEST_EMAILS[0];
  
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
    'login response < 2s': (r) => r.timings.duration < 2000,
  });

  // Log success/failure to console
  if (loginRes.status === 200) {
    console.log(`✓ LOGIN SUCCESS - Status: 200, Email: ${email}, Response Time: ${loginRes.timings.duration.toFixed(0)}ms`);
    loginSuccessCount.add(1);
  } else {
    console.log(`✗ LOGIN FAILED - Status: ${loginRes.status}, Email: ${email}, Response: ${loginRes.body.substring(0, 100)}`);
    loginFailureCount.add(1);
  }

  // Extract access token from response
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

    // Log profile success/failure to console
    if (profileRes.status === 200) {
      console.log(`✓ PROFILE SUCCESS - Status: 200, Response Time: ${profileRes.timings.duration.toFixed(0)}ms`);
      profileSuccessCount.add(1);
    } else {
      console.log(`✗ PROFILE FAILED - Status: ${profileRes.status}, Response: ${profileRes.body.substring(0, 100)}`);
      profileFailureCount.add(1);
    }
  }

  sleep(1);
}

// Print a concise summary to stdout at the end
export function handleSummary(data) {
  const lines = [];
  lines.push('Summary (access-token-test):');
  lines.push(`  Login:   success=${data.metrics.login_success?.count || 0}, failed=${data.metrics.login_failure?.count || 0}`);
  lines.push(`  Profile: success=${data.metrics.profile_success?.count || 0}, failed=${data.metrics.profile_failure?.count || 0}`);
  return {
    stdout: lines.join('\n') + '\n',
  };
}

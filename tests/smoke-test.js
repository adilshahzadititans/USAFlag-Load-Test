import http from 'k6/http';
import { check } from 'k6';
import { TEST_EMAILS, PASSWORD } from '../data/emails.js';

// Simple smoke test: 1 VU, 1 iteration, using only the first email
export const options = {
  vus: 1,
  iterations: 1,
};

const BASE_URL = 'https://prod-auth-service.azurewebsites.net';

export default function () {
  // Use only the first email address
  const email = TEST_EMAILS[0];
  
  console.log(`\n🧪 Running smoke test with email: ${email}\n`);

  // Step 1: Login and get access token
  const loginRes = http.post(
    `${BASE_URL}/api/v1/token/access-token`,
    JSON.stringify({
      emailAddress: email,
      password: PASSWORD,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    }
  );

  const loginCheck = check(loginRes, {
    '✓ Login Status 200': (r) => r.status === 200,
    '✓ Login Response Time < 5s': (r) => r.timings.duration < 5000,
    '✓ Login Has Response Body': (r) => r.body && r.body.length > 0,
  });

  if (loginRes.status === 200) {
    console.log(`✓ LOGIN SUCCESS - Status: ${loginRes.status}, Response Time: ${loginRes.timings.duration.toFixed(0)}ms`);
  } else {
    console.log(`✗ LOGIN FAILED - Status: ${loginRes.status}, Response: ${loginRes.body.substring(0, 200)}`);
    return; // Exit early if login fails
  }

  // Extract access token from response
  let token;
  try {
    const jsonResponse = loginRes.json();
    token = jsonResponse.response?.accessToken;
    
    if (token) {
      console.log(`✓ Token extracted successfully (${token.substring(0, 20)}...)`);
    } else {
      console.log(`✗ Token extraction failed - Response structure: ${JSON.stringify(jsonResponse).substring(0, 200)}`);
      return;
    }
  } catch (e) {
    console.log(`✗ Token extraction error: ${e.message}`);
    return;
  }

  // Step 2: Use token for protected API call
  if (token) {
    const profileRes = http.get(`${BASE_URL}/api/v1/profile/get-profile`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const profileCheck = check(profileRes, {
      '✓ Profile Status 200': (r) => r.status === 200,
      '✓ Profile Response Time < 5s': (r) => r.timings.duration < 5000,
      '✓ Profile Has Response Body': (r) => r.body && r.body.length > 0,
    });

    if (profileRes.status === 200) {
      console.log(`✓ PROFILE SUCCESS - Status: ${profileRes.status}, Response Time: ${profileRes.timings.duration.toFixed(0)}ms`);
      console.log(`\n✅ All checks passed! System is working correctly.\n`);
    } else {
      console.log(`✗ PROFILE FAILED - Status: ${profileRes.status}, Response: ${profileRes.body.substring(0, 200)}`);
    }
  }
}

// Print summary
export function handleSummary(data) {
  const checks = data.metrics.checks || {};
  const totalChecks = checks.values ? Object.keys(checks.values).length : 0;
  const passedChecks = checks.values ? Object.values(checks.values).filter(v => v === 1).length : 0;

  const lines = [];
  lines.push('\n════════════════════════════════════════');
  lines.push('SMOKE TEST SUMMARY');
  lines.push('════════════════════════════════════════');
  lines.push(`  Email Used: ${TEST_EMAILS[0]}`);
  lines.push(`  Checks: ${passedChecks}/${totalChecks} passed`);
  lines.push(`  HTTP Requests: ${data.metrics.http_reqs?.count || 0}`);
  lines.push(`  Failed Requests: ${data.metrics.http_req_failed?.count || 0}`);
  lines.push('════════════════════════════════════════\n');

  return {
    stdout: lines.join('\n'),
  };
}


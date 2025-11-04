import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Counter } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { TEST_EMAILS, PASSWORD } from '../data/emails.js';

// Custom metrics for comprehensive tracking
const loginErrorRate = new Rate('login_errors');
const profileErrorRate = new Rate('profile_errors');
const totalLogins = new Counter('total_logins');
const totalProfiles = new Counter('total_profiles');
const tokenExtractionFailures = new Counter('token_extraction_failures');

const BASE_URL = 'https://prod-auth-service.azurewebsites.net';

// Comprehensive 4-hour load test covering all scenarios
export const options = {
  stages: [
    // ==========================================
    // PHASE 1: LOAD TEST (30 minutes)
    // Gradual ramp-up to establish baseline
    // ==========================================
    { duration: '10m', target: 1000 },   // Ramp to 1,000 users
    { duration: '20m', target: 1000 },   // Maintain 1,000 users
    
    // ==========================================
    // PHASE 2: STRESS TEST (1 hour)
    // Increase load to find breaking point
    // ==========================================
    { duration: '20m', target: 5000 },   // Ramp to 5,000 users
    { duration: '40m', target: 5000 },   // Sustain 5,000 users
    
    // ==========================================
    // PHASE 3: SPIKE TEST (30 minutes)
    // Sudden load spikes and recovery
    // ==========================================
    { duration: '5m', target: 2000 },    // Drop to 2,000
    { duration: '5m', target: 8000 },    // SPIKE to 8,000 users
    { duration: '10m', target: 8000 },   // Hold spike
    { duration: '5m', target: 3000 },    // Recover to 3,000
    { duration: '5m', target: 12000 },   // BIGGER SPIKE to 12,000
    { duration: '10m', target: 5000 },   // Recovery back to 5,000
    
    // ==========================================
    // PHASE 4: ENDURANCE TEST (1.5 hours)
    // Sustained load over extended period
    // ==========================================
    { duration: '20m', target: 8000 },   // Settle at 8,000 users
    { duration: '30m', target: 8000 },   // Endure for 30 minutes
    { duration: '40m', target: 8000 },   // Continue endurance
    
    // ==========================================
    // PHASE 5: VOLUME TEST (30 minutes)
    // High throughput testing
    // ==========================================
    { duration: '10m', target: 10000 },  // High volume 10,000 users
    { duration: '20m', target: 10000 },  // Maintain high volume
    
    // ==========================================
    // PHASE 6: SCALABILITY TEST (30 minutes)
    // Progressive scaling up and down
    // ==========================================
    { duration: '10m', target: 5000 },   // Scale down
    { duration: '10m', target: 15000 },  // Scale up to 15,000
    { duration: '10m', target: 5000 },   // Scale down again
    
    // ==========================================
    // PHASE 7: RECOVERY TEST (30 minutes)
    // Gradual ramp-down and cleanup
    // ==========================================
    { duration: '15m', target: 3000 },   // Maintain normal load
    { duration: '15m', target: 0 },      // Gradual ramp to zero
  ],
  thresholds: {
    // Overall HTTP performance (relaxed for long duration)
    http_req_duration: ['p(95)<5000', 'p(99)<10000'], // 95% under 5s, 99% under 10s
    http_req_failed: ['rate<0.20'], // Less than 20% failures (allows for extended duration)
    
    // Custom metrics
    login_errors: ['rate<0.15'],
    profile_errors: ['rate<0.20'],
    
    // Iteration performance
    iteration_duration: ['p(95)<10000'],
  },
};

export default function () {
  const email = TEST_EMAILS[Math.floor(Math.random() * TEST_EMAILS.length)];
  
  // Group transaction for better reporting
  group('Authentication Flow', function () {
    // ==========================================
    // STEP 1: LOGIN AND AUTHENTICATION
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
        phase: 'login',
        method: 'POST'
      },
    });

    const loginChecks = check(loginRes, {
      '✓ Login Status 200': (r) => r.status === 200,
      '✓ Login Response Time < 3s': (r) => r.timings.duration < 3000,
      '✓ Login Has Response Body': (r) => r.body && r.body.length > 0,
      '✓ Login Response Content-Type JSON': (r) => {
        const contentType = r.headers['Content-Type'] || '';
        return contentType.includes('application/json');
      },
    });

    loginErrorRate.add(!loginChecks);
    totalLogins.add(1);

    // Log success/failure to console
    if (loginRes.status === 200) {
      console.log(`✓ LOGIN SUCCESS - Status: 200, Email: ${email}, Response Time: ${loginRes.timings.duration.toFixed(0)}ms`);
    } else {
      console.log(`✗ LOGIN FAILED - Status: ${loginRes.status}, Email: ${email}, Response: ${loginRes.body.substring(0, 100)}`);
    }

    // Extract access token from response
    let token;
    let tokenExtracted = false;
    try {
      const jsonResponse = loginRes.json();
      token = jsonResponse.response?.accessToken;
      tokenExtracted = token !== undefined && token !== null;
      
      // Log token extraction failures
      if (!tokenExtracted) {
        tokenExtractionFailures.add(1);
      }
    } catch (e) {
      tokenExtractionFailures.add(1);
    }

    check(loginRes, {
      '✓ Token Successfully Extracted': () => tokenExtracted,
    });

    // Only proceed if we have a valid token
    if (token) {
      // ==========================================
      // STEP 2: PROTECTED PROFILE API
      // ==========================================
      const profileRes = http.get(`${BASE_URL}/api/v1/profile/get-profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        tags: { 
          name: 'Profile',
          endpoint: '/api/v1/profile/get-profile',
          phase: 'profile',
          method: 'GET'
        },
      });

      const profileChecks = check(profileRes, {
        '✓ Profile Status 200': (r) => r.status === 200,
        '✓ Profile Response Time < 3s': (r) => r.timings.duration < 3000,
        '✓ Profile Has User Data': (r) => {
          try {
            const data = r.json();
            return data.response && data.response.userId;
          } catch (e) {
            return false;
          }
        },
        '✓ Profile Response Valid JSON': (r) => {
          try {
            r.json();
            return true;
          } catch (e) {
            return false;
          }
        },
      });

      profileErrorRate.add(!profileChecks);
      totalProfiles.add(1);

      // Log profile success/failure to console
      if (profileRes.status === 200) {
        console.log(`✓ PROFILE SUCCESS - Status: 200, Response Time: ${profileRes.timings.duration.toFixed(0)}ms`);
      } else {
        console.log(`✗ PROFILE FAILED - Status: ${profileRes.status}, Response: ${profileRes.body.substring(0, 100)}`);
      }
    }
  });

  // Random think time between 1-4 seconds (simulates real user behavior)
  sleep(Math.random() * 3 + 1);
}

// Generate comprehensive HTML report
export function handleSummary(data) {
  return {
    'load-test-report-4hour.html': htmlReport(data),
  };
}


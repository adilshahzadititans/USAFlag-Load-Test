import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Counter, Trend, Gauge } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { TEST_EMAILS, PASSWORD } from '../data/emails.js';

// ==========================================
// CUSTOM METRICS FOR COMPREHENSIVE TRACKING
// ==========================================

// Error Rates
const loginErrorRate = new Rate('login_errors');
const profileErrorRate = new Rate('profile_errors');
const httpErrorRate = new Rate('http_errors');

// Success/Failure Counters
const loginSuccessCount = new Counter('login_success');
const loginFailureCount = new Counter('login_failure');
const profileSuccessCount = new Counter('profile_success');
const profileFailureCount = new Counter('profile_failure');
const tokenExtractionFailures = new Counter('token_extraction_failures');

// Response Time Trends (by endpoint)
const loginResponseTime = new Trend('login_response_time_ms');
const profileResponseTime = new Trend('profile_response_time_ms');
const totalRequestTime = new Trend('total_request_time_ms');

// System Health Metrics
const activeUsers = new Gauge('active_users');
const requestsPerSecond = new Gauge('requests_per_second');
const errorRate = new Gauge('error_rate_percent');

// Performance Degradation Tracking
const p50ResponseTime = new Trend('p50_response_time');
const p95ResponseTime = new Trend('p95_response_time');
const p99ResponseTime = new Trend('p99_response_time');

// Phase-specific metrics
const phaseBaselineTime = new Trend('phase_baseline_time');
const phaseLoadTime = new Trend('phase_load_time');
const phaseStressTime = new Trend('phase_stress_time');
const phaseSpikeTime = new Trend('phase_spike_time');
const phaseEnduranceTime = new Trend('phase_endurance_time');
const phaseVolumeTime = new Trend('phase_volume_time');

const BASE_URL = 'https://prod-auth-service.azurewebsites.net';

// Track current phase for metrics
let currentPhase = 'baseline';

// ==========================================
// COMPREHENSIVE LOAD TEST CONFIGURATION
// Target: 5000 Users with gradual ramp-up
// ==========================================
export const options = {
  stages: [
    // ==========================================
    // PHASE 1: BASELINE & WARM-UP (10 minutes)
    // Very slow, very basic - establish baseline
    // ==========================================
    { duration: '2m', target: 10 },      // Start with just 10 users
    { duration: '2m', target: 25 },      // Slowly to 25 users
    { duration: '2m', target: 50 },      // Gradually to 50 users
    { duration: '2m', target: 100 },     // Build to 100 users
    { duration: '2m', target: 100 },     // Maintain 100 for baseline

    // ==========================================
    // PHASE 2: LOAD TESTING (20 minutes)
    // Normal expected load - gradual increase
    // ==========================================
    { duration: '3m', target: 200 },     // Increase to 200 users
    { duration: '3m', target: 500 },     // Build to 500 users
    { duration: '4m', target: 1000 },    // Reach 1,000 users
    { duration: '5m', target: 1000 },    // Sustain 1,000 users (normal load)
    { duration: '5m', target: 1500 },    // Push to 1,500 users

    // ==========================================
    // PHASE 3: STRESS TESTING (25 minutes)
    // Find breaking point - push beyond normal
    // ==========================================
    { duration: '5m', target: 2000 },    // Stress: 2,000 users
    { duration: '5m', target: 3000 },     // Stress: 3,000 users
    { duration: '5m', target: 4000 },     // Stress: 4,000 users
    { duration: '5m', target: 5000 },     // Target: 5,000 users
    { duration: '5m', target: 5000 },    // Sustain 5,000 users (stress)

    // ==========================================
    // PHASE 4: SPIKE TESTING (15 minutes)
    // Sudden traffic spikes and recovery
    // ==========================================
    { duration: '2m', target: 3000 },    // Drop to 3,000 (recovery)
    { duration: '2m', target: 6000 },     // SPIKE to 6,000 (sudden jump)
    { duration: '3m', target: 6000 },     // Hold spike
    { duration: '2m', target: 3500 },    // Recover to 3,500
    { duration: '2m', target: 7000 },     // BIGGER SPIKE to 7,000
    { duration: '2m', target: 7000 },     // Hold big spike
    { duration: '2m', target: 4000 },     // Recovery

    // ==========================================
    // PHASE 5: ENDURANCE TESTING (30 minutes)
    // Sustained load over extended period
    // ==========================================
    { duration: '5m', target: 3500 },    // Settle at 3,500 users
    { duration: '10m', target: 3500 },    // Endure for 10 minutes
    { duration: '10m', target: 3500 },    // Continue endurance
    { duration: '5m', target: 4000 },    // Slight increase to 4,000

    // ==========================================
    // PHASE 6: VOLUME TESTING (20 minutes)
    // High throughput testing at peak load
    // ==========================================
    { duration: '5m', target: 4500 },     // Increase to 4,500
    { duration: '5m', target: 5000 },     // Peak volume: 5,000 users
    { duration: '5m', target: 5000 },     // Maintain peak volume
    { duration: '5m', target: 5000 },     // Continue peak volume

    // ==========================================
    // PHASE 7: SCALABILITY TESTING (20 minutes)
    // Progressive scaling up and down
    // ==========================================
    { duration: '3m', target: 4000 },     // Scale down to 4,000
    { duration: '3m', target: 5000 },     // Scale up to 5,000
    { duration: '3m', target: 3000 },     // Scale down to 3,000
    { duration: '3m', target: 5000 },     // Scale up to 5,000 again
    { duration: '4m', target: 4000 },     // Scale down to 4,000
    { duration: '4m', target: 5000 },     // Final scale up to 5,000

    // ==========================================
    // PHASE 8: RECOVERY TESTING (15 minutes)
    // Gradual ramp-down and system recovery
    // ==========================================
    { duration: '3m', target: 3500 },   // Gradual decrease to 3,500
    { duration: '3m', target: 2000 },    // Decrease to 2,000
    { duration: '3m', target: 1000 },     // Decrease to 1,000
    { duration: '3m', target: 500 },      // Decrease to 500
    { duration: '3m', target: 0 },       // Gradual ramp to zero
  ],

  thresholds: {
    // Overall HTTP Performance
    http_req_duration: [
      'p(50)<2000',   // 50% of requests under 2s
      'p(75)<3500',   // 75% of requests under 3.5s
      'p(90)<5000',   // 90% of requests under 5s
      'p(95)<7000',   // 95% of requests under 7s
      'p(99)<10000',  // 99% of requests under 10s
    ],
    http_req_failed: ['rate<0.15'], // Less than 15% failures

    // Custom Error Rates
    login_errors: ['rate<0.10'],      // Less than 10% login errors
    profile_errors: ['rate<0.15'],     // Less than 15% profile errors

    // Response Time by Endpoint
    'login_response_time_ms': [
      'p(95)<5000',   // 95% login requests under 5s
      'p(99)<8000',   // 99% login requests under 8s
    ],
    'profile_response_time_ms': [
      'p(95)<4000',   // 95% profile requests under 4s
      'p(99)<7000',   // 99% profile requests under 7s
    ],

    // Iteration Performance
    iteration_duration: ['p(95)<12000'], // 95% of iterations under 12s

    // Throughput
    http_reqs: ['rate>100'], // At least 100 requests per second
  },
};

// Track phase based on current VU count
export function setup() {
  return {
    startTime: new Date().toISOString(),
    testPhase: 'baseline',
  };
}

// ==========================================
// MAIN TEST FUNCTION
// ==========================================
export default function (data) {
  // Determine current phase based on VU count
  const vuCount = __VU || 0;
  if (vuCount <= 100) currentPhase = 'baseline';
  else if (vuCount <= 1500) currentPhase = 'load';
  else if (vuCount <= 5000) currentPhase = 'stress';
  else if (vuCount > 5000) currentPhase = 'spike';

  // Update active users gauge
  activeUsers.add(__VU || 0);

  // Select random email from available pool
  const email = TEST_EMAILS[Math.floor(Math.random() * TEST_EMAILS.length)];

  // Group authentication flow for better reporting
  group('Authentication Flow', function () {
    // ==========================================
    // STEP 1: LOGIN AND AUTHENTICATION
    // ==========================================
    const loginStartTime = Date.now();
    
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
        tags: {
          name: 'Authentication',
          endpoint: '/api/v1/token/access-token',
          phase: currentPhase,
          method: 'POST',
          test_type: 'login',
        },
      }
    );

    const loginDuration = Date.now() - loginStartTime;
    loginResponseTime.add(loginRes.timings.duration);
    
    // Track phase-specific times
    if (currentPhase === 'baseline') phaseBaselineTime.add(loginRes.timings.duration);
    else if (currentPhase === 'load') phaseLoadTime.add(loginRes.timings.duration);
    else if (currentPhase === 'stress') phaseStressTime.add(loginRes.timings.duration);
    else if (currentPhase === 'spike') phaseSpikeTime.add(loginRes.timings.duration);

    // Comprehensive login checks
    const loginChecks = check(loginRes, {
      '✓ Login Status 200': (r) => r.status === 200,
      '✓ Login Response Time < 5s': (r) => r.timings.duration < 5000,
      '✓ Login Has Response Body': (r) => r.body && r.body.length > 0,
      '✓ Login Response Content-Type JSON': (r) =>
        (r.headers['Content-Type'] || '').includes('application/json'),
      '✓ Login Response Not Empty': (r) => r.body && r.body.trim().length > 0,
    });

    loginErrorRate.add(!loginChecks);
    httpErrorRate.add(loginRes.status >= 400);

    if (loginRes.status === 200) {
      loginSuccessCount.add(1);
      if (__ITER % 100 === 0) {
        console.log(
          `✓ [${currentPhase.toUpperCase()}] LOGIN SUCCESS - VU: ${__VU}, Email: ${email.substring(0, 20)}..., Response Time: ${loginRes.timings.duration.toFixed(0)}ms`
        );
      }
    } else {
      loginFailureCount.add(1);
      console.log(
        `✗ [${currentPhase.toUpperCase()}] LOGIN FAILED - Status: ${loginRes.status}, Email: ${email}, Response: ${loginRes.body.substring(0, 150)}`
      );
    }

    // Extract access token from response
    let token;
    let tokenExtracted = false;
    try {
      const jsonResponse = loginRes.json();
      token = jsonResponse.response?.accessToken;
      tokenExtracted = token !== undefined && token !== null;
      
      if (!tokenExtracted) {
        tokenExtractionFailures.add(1);
        console.log(
          `✗ Token extraction failed - Email: ${email}, Response: ${JSON.stringify(jsonResponse).substring(0, 200)}`
        );
      }
    } catch (e) {
      tokenExtractionFailures.add(1);
      console.log(`✗ Token extraction error: ${e.message}`);
    }

    check(loginRes, {
      '✓ Token Extracted Successfully': () => tokenExtracted,
    });

    // ==========================================
    // STEP 2: PROTECTED API CALL WITH TOKEN
    // ==========================================
    if (token) {
      const profileStartTime = Date.now();
      
      const profileRes = http.get(`${BASE_URL}/api/v1/profile/get-profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        tags: {
          name: 'Profile',
          endpoint: '/api/v1/profile/get-profile',
          phase: currentPhase,
          method: 'GET',
          test_type: 'profile',
        },
      });

      const profileDuration = Date.now() - profileStartTime;
      profileResponseTime.add(profileRes.timings.duration);
      totalRequestTime.add(loginDuration + profileDuration);

      // Track phase-specific times
      if (currentPhase === 'endurance') phaseEnduranceTime.add(profileRes.timings.duration);
      else if (currentPhase === 'volume') phaseVolumeTime.add(profileRes.timings.duration);

      // Comprehensive profile checks
      const profileChecks = check(profileRes, {
        '✓ Profile Status 200': (r) => r.status === 200,
        '✓ Profile Response Time < 4s': (r) => r.timings.duration < 4000,
        '✓ Profile Has Response Body': (r) => r.body && r.body.length > 0,
        '✓ Profile Response Content-Type JSON': (r) =>
          (r.headers['Content-Type'] || '').includes('application/json'),
        '✓ Profile Response Valid': (r) => {
          try {
            const json = r.json();
            return json !== null && typeof json === 'object';
          } catch (e) {
            return false;
          }
        },
      });

      profileErrorRate.add(!profileChecks);
      httpErrorRate.add(profileRes.status >= 400);

      if (profileRes.status === 200) {
        profileSuccessCount.add(1);
        if (__ITER % 100 === 0) {
          console.log(
            `✓ [${currentPhase.toUpperCase()}] PROFILE SUCCESS - Response Time: ${profileRes.timings.duration.toFixed(0)}ms`
          );
        }
      } else {
        profileFailureCount.add(1);
        console.log(
          `✗ [${currentPhase.toUpperCase()}] PROFILE FAILED - Status: ${profileRes.status}, Response: ${profileRes.body.substring(0, 150)}`
        );
      }

      // Calculate and update performance metrics
      const totalTime = loginDuration + profileDuration;
      p50ResponseTime.add(totalTime);
      p95ResponseTime.add(totalTime);
      p99ResponseTime.add(totalTime);
    }
  });

  // Simulated user think time: 1-4 seconds (realistic user behavior)
  sleep(Math.random() * 3 + 1);
}

// ==========================================
// COMPREHENSIVE HTML REPORT GENERATION
// ==========================================
export function handleSummary(data) {
  const metrics = data.metrics;
  const state = data.state;

  // Calculate key statistics
  const totalRequests = metrics.http_reqs?.count || 0;
  const failedRequests = metrics.http_req_failed?.count || 0;
  const successRate = totalRequests > 0 ? ((totalRequests - failedRequests) / totalRequests) * 100 : 0;
  const avgResponseTime = metrics.http_req_duration?.avg || 0;
  const p95ResponseTime = metrics.http_req_duration?.['p(95)'] || 0;
  const p99ResponseTime = metrics.http_req_duration?.['p(99)'] || 0;
  
  const loginSuccess = metrics.login_success?.count || 0;
  const loginFailure = metrics.login_failure?.count || 0;
  const profileSuccess = metrics.profile_success?.count || 0;
  const profileFailure = metrics.profile_failure?.count || 0;

  // Calculate throughput
  const durationSeconds = (state?.testRunDurationMs || 0) / 1000 || 1;
  const throughput = totalRequests / durationSeconds;
  const iterations = metrics.iterations?.count || 0;

  // Calculate error rates
  const loginErrorRate = loginSuccess + loginFailure > 0 
    ? (loginFailure / (loginSuccess + loginFailure)) * 100 
    : 0;
  const profileErrorRate = profileSuccess + profileFailure > 0 
    ? (profileFailure / (profileSuccess + profileFailure)) * 100 
    : 0;

  // Detect degradation points (simplified - could be enhanced)
  const degradationPoints = [];
  if (p95ResponseTime > 5000) {
    degradationPoints.push({
      metric: 'p95 Response Time',
      value: p95ResponseTime.toFixed(0) + 'ms',
      threshold: '5000ms',
      severity: p95ResponseTime > 8000 ? 'HIGH' : 'MEDIUM',
    });
  }
  if (successRate < 90) {
    degradationPoints.push({
      metric: 'Success Rate',
      value: successRate.toFixed(2) + '%',
      threshold: '90%',
      severity: successRate < 85 ? 'HIGH' : 'MEDIUM',
    });
  }
  if (loginErrorRate > 10) {
    degradationPoints.push({
      metric: 'Login Error Rate',
      value: loginErrorRate.toFixed(2) + '%',
      threshold: '10%',
      severity: loginErrorRate > 15 ? 'HIGH' : 'MEDIUM',
    });
  }

  // Console summary
  const summaryLines = [];
  summaryLines.push('\n═══════════════════════════════════════════════════════════');
  summaryLines.push('        COMPREHENSIVE LOAD TEST SUMMARY - 5000 USERS        ');
  summaryLines.push('═══════════════════════════════════════════════════════════');
  summaryLines.push(`\n📊 TEST OVERVIEW`);
  summaryLines.push(`   Total Duration: ${(durationSeconds / 60).toFixed(2)} minutes`);
  summaryLines.push(`   Total Iterations: ${iterations.toLocaleString()}`);
  summaryLines.push(`   Peak VUs: ${state?.vus || 'N/A'}`);
  
  summaryLines.push(`\n📈 REQUEST METRICS`);
  summaryLines.push(`   Total Requests: ${totalRequests.toLocaleString()}`);
  summaryLines.push(`   Failed Requests: ${failedRequests.toLocaleString()} (${((failedRequests / totalRequests) * 100).toFixed(2)}%)`);
  summaryLines.push(`   Success Rate: ${successRate.toFixed(2)}%`);
  summaryLines.push(`   Throughput: ${throughput.toFixed(2)} requests/second`);
  
  summaryLines.push(`\n⏱️  RESPONSE TIMES`);
  summaryLines.push(`   Average: ${avgResponseTime.toFixed(0)}ms`);
  summaryLines.push(`   P95 (95th percentile): ${p95ResponseTime.toFixed(0)}ms`);
  summaryLines.push(`   P99 (99th percentile): ${p99ResponseTime.toFixed(0)}ms`);
  
  summaryLines.push(`\n🔐 AUTHENTICATION METRICS`);
  summaryLines.push(`   Login Success: ${loginSuccess.toLocaleString()}`);
  summaryLines.push(`   Login Failures: ${loginFailure.toLocaleString()} (${loginErrorRate.toFixed(2)}%)`);
  summaryLines.push(`   Profile Success: ${profileSuccess.toLocaleString()}`);
  summaryLines.push(`   Profile Failures: ${profileFailure.toLocaleString()} (${profileErrorRate.toFixed(2)}%)`);
  summaryLines.push(`   Token Extraction Failures: ${metrics.token_extraction_failures?.count || 0}`);
  
  if (degradationPoints.length > 0) {
    summaryLines.push(`\n⚠️  PERFORMANCE DEGRADATION DETECTED`);
    degradationPoints.forEach((point, idx) => {
      summaryLines.push(`   ${idx + 1}. ${point.metric}: ${point.value} (Threshold: ${point.threshold}) [${point.severity} SEVERITY]`);
    });
  } else {
    summaryLines.push(`\n✅ NO MAJOR PERFORMANCE DEGRADATION DETECTED`);
  }
  
  summaryLines.push(`\n═══════════════════════════════════════════════════════════`);
  summaryLines.push(`\n📄 Detailed HTML report: comprehensive-5000-users-report.html\n`);

  return {
    'comprehensive-5000-users-report.html': htmlReport(data, {
      title: 'Comprehensive Load Test - 5000 Users',
      description: `
        <h2>Load Test Overview</h2>
        <p>This comprehensive test targets 5,000 concurrent users with gradual ramp-up through multiple phases:</p>
        <ul>
          <li><strong>Phase 1:</strong> Baseline & Warm-up (10 min) - 10 to 100 users</li>
          <li><strong>Phase 2:</strong> Load Testing (20 min) - 200 to 1,500 users</li>
          <li><strong>Phase 3:</strong> Stress Testing (25 min) - 2,000 to 5,000 users</li>
          <li><strong>Phase 4:</strong> Spike Testing (15 min) - Sudden spikes to 6,000-7,000 users</li>
          <li><strong>Phase 5:</strong> Endurance Testing (30 min) - Sustained 3,500-4,000 users</li>
          <li><strong>Phase 6:</strong> Volume Testing (20 min) - Peak volume at 5,000 users</li>
          <li><strong>Phase 7:</strong> Scalability Testing (20 min) - Progressive scaling</li>
          <li><strong>Phase 8:</strong> Recovery Testing (15 min) - Gradual ramp-down</li>
        </ul>
        <h3>Key Metrics</h3>
        <ul>
          <li>Total Requests: ${totalRequests.toLocaleString()}</li>
          <li>Success Rate: ${successRate.toFixed(2)}%</li>
          <li>Average Response Time: ${avgResponseTime.toFixed(0)}ms</li>
          <li>P95 Response Time: ${p95ResponseTime.toFixed(0)}ms</li>
          <li>Throughput: ${throughput.toFixed(2)} req/s</li>
        </ul>
        ${degradationPoints.length > 0 ? `
        <h3>⚠️ Performance Degradation Points</h3>
        <ul>
          ${degradationPoints.map(p => `<li><strong>${p.metric}:</strong> ${p.value} (Threshold: ${p.threshold}) - <span style="color: ${p.severity === 'HIGH' ? 'red' : 'orange'}">${p.severity}</span></li>`).join('')}
        </ul>
        ` : '<h3>✅ No Major Performance Degradation Detected</h3>'}
      `,
    }),
    stdout: summaryLines.join('\n') + '\n',
  };
}


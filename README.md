# USA Flag Player Portal - Load Testing with k6

This repository contains k6 load testing scripts for the USA Flag Player Portal.

## API Base URLs
- **Authentication Service**: `https://prod-auth-service.azurewebsites.net`
- **Portal**: `https://prod-usaflag-player-portal.azurewebsites.net`

## Prerequisites

### Installing k6

#### Windows (Chocolatey)
```bash
choco install k6
```

#### Windows (Manual)
1. Download the latest Windows binary from: https://github.com/grafana/k6/releases
2. Extract and add to PATH, or use directly

#### Windows (Scoop)
```bash
scoop install k6
```

#### Windows (Winget)
```bash
winget install k6
```

#### Alternative: Use Docker
```bash
docker pull grafana/k6
```

### Verify Installation
```bash
k6 version
```

## Project Structure

```
├── tests/
│   ├── access-token-test.js          # Quick authentication test (30s)
│   ├── load-test.js                  # Basic load test
│   ├── load-test-large-scale.js      # Large-scale load test
│   ├── comprehensive-10min-test.js   # Comprehensive 10-min test with all scenarios
│   ├── comprehensive-3hour-test.js   # Comprehensive 3-hour test with all scenarios ⭐
│   └── comprehensive-4hour-test.js   # Comprehensive 4-hour extended test
├── data/
│   ├── payloads.js                   # Test payload data
│   └── emails.js                     # 870+ test email accounts
├── config/
│   └── scenarios.js                  # Test scenarios configuration
├── load-test-report.html             # Generated HTML test report (10min)
├── load-test-report-3hour.html       # Generated HTML test report (3hour)
├── load-test-report-4hour.html       # Generated HTML test report (4hour)
└── README.md
```

## Running Tests

### Run authentication test (default)
```bash
k6 run tests/access-token-test.js
# or
npm test
```

### Run with custom VUs and duration
```bash
k6 run --vus 10 --duration 30s tests/access-token-test.js
# or
npm run test:custom
```

### Run load test
```bash
k6 run tests/load-test.js
# or
npm run test:load
```

### Comprehensive 4-Hour Extended Test (Recommended for Full Coverage)
```bash
k6 run tests/comprehensive-4hour-test.js
# or
npm run test:4hour
# or
npm run test:extended
```

**This test includes ALL scenarios:**
- ✅ **Phase 1: Load Test** (30 min) - Gradual ramp-up to **1,000 users**
- ✅ **Phase 2: Stress Test** (1 hour) - Increase to **5,000 users**, sustain
- ✅ **Phase 3: Spike Test** (30 min) - Multiple spikes: **8,000, then 12,000 users**
- ✅ **Phase 4: Endurance Test** (1.5 hours) - Sustained load at **8,000 users**
- ✅ **Phase 5: Volume Test** (30 min) - High throughput at **10,000 users**
- ✅ **Phase 6: Scalability Test** (30 min) - Progressive scaling up to **15,000 users**
- ✅ **Phase 7: Recovery Test** (30 min) - Gradual ramp-down to 0
- ✅ **Tests all 870 email accounts** with password: `12345678`
- ✅ **Automatic HTML Report**: `load-test-report-4hour.html`

### Comprehensive 10-Minute Test (Quick Version)
```bash
k6 run tests/comprehensive-10min-test.js
# or
npm run test:10min
# or
npm run test:comprehensive
```

**This test includes:**
- ✅ **Load Test**: Gradual ramp-up to 50 users
- ✅ **Stress Test**: Increase to 100 users  
- ✅ **Spike Test**: Sudden spike to 200 users
- ✅ **Recovery Test**: Gradual ramp-down
- ✅ **Automatic HTML Report**: `load-test-report.html`

### Using npm scripts
```bash
npm test                    # Quick authentication test (30s)
npm run test:access         # Quick authentication test (30s)
npm run test:load           # Basic load test
npm run test:10min          # Comprehensive 10-min test with HTML report
npm run test:3hour          # Comprehensive 3-hour test ⭐ RECOMMENDED
npm run test:extended       # Comprehensive 3-hour test ⭐ RECOMMENDED
npm run test:4hour          # Comprehensive 4-hour extended test
npm run test:comprehensive  # Comprehensive 10-min test with HTML report
npm run test:custom         # Custom VUs/duration
```

### Using Docker
```bash
docker run -i grafana/k6 run - <tests/access-token-test.js
```

## Test Scenarios

### Comprehensive 3-Hour Test ⭐ RECOMMENDED
**File**: `tests/comprehensive-3hour-test.js`

**Balanced load testing suite covering ALL testing types:**

#### Phase Breakdown:
1. **Load Test** (20 minutes)
   - Gradual ramp: **50 → 100 → 200 → 500 → 1,000** users over 20 minutes
   - Slow, progressive growth to avoid rate limits
   - Objective: Establish baseline performance without triggering throttling

2. **Stress Test** (40 minutes)
   - Ramp: 1,000 → 2,000 users (10 min), then → 5,000 (15 min)
   - Sustain: 5,000 users for 15 minutes
   - Objective: Find system breaking points gradually

3. **Spike Test** (20 minutes)
   - Drop to 3,000 users (5 min)
   - Spike to 8,000 users (5 min)
   - Hold spike (5 min)
   - Recover to 4,000 (3 min)
   - BIGGER spike to 12,000 users (2 min)
   - Objective: Test sudden load impacts and recovery

4. **Endurance Test** (1 hour)
   - Settle at 8,000 users (10 min)
   - Sustain for 20 minutes
   - Continue endurance (30 min)
   - Objective: Memory leaks, resource stability over time

5. **Volume Test** (20 minutes)
   - Ramp to 10,000 users (10 min)
   - Maintain high volume (10 min)
   - Objective: High throughput capabilities

6. **Scalability Test** (20 minutes)
   - Scale down to 5,000 (5 min)
   - Scale up to 15,000 (10 min)
   - Scale back down (5 min)
   - Objective: Progressive scaling behavior

7. **Recovery Test** (20 minutes)
   - Normal load at 3,000 (10 min)
   - Gradual ramp to zero (10 min)
   - Objective: Post-load recovery analysis

**Run with:**
```bash
npm run test:3hour
# or
k6 run tests/comprehensive-3hour-test.js
```

**Features:**
- Tests ALL 870 email accounts with password: `12345678`
- Login + Profile API endpoints
- Comprehensive metrics tracking (counters, rates, percentiles)
- Automatic HTML report: `load-test-report-3hour.html`
- Peak users: **15,000**
- Response time checks (< 3s for critical paths)
- Content-type validation
- Token extraction tracking
- Transaction grouping for better reporting

**Total Duration:** 3 hours (180 minutes)

---

### Comprehensive 4-Hour Extended Test
**File**: `tests/comprehensive-4hour-test.js`

**The most complete load testing suite covering ALL testing types:**

#### Phase Breakdown:
1. **Load Test** (30 minutes)
   - Ramp: 0 → 1,000 users over 10 minutes
   - Sustain: 1,000 users for 20 minutes
   - Objective: Establish baseline performance

2. **Stress Test** (1 hour)
   - Ramp: 1,000 → 5,000 users over 20 minutes  
   - Sustain: 5,000 users for 40 minutes
   - Objective: Find system breaking points

3. **Spike Test** (30 minutes)
   - Drop to 2,000 users (5 min)
   - Spike to 8,000 users (5 min)
   - Hold spike (10 min)
   - Recover to 3,000 (5 min)
   - BIGGER spike to 12,000 users (10 min)
   - Objective: Test sudden load impacts and recovery

4. **Endurance Test** (1.5 hours)
   - Settle at 8,000 users (20 min)
   - Sustain for 30 minutes
   - Continue endurance (40 min)
   - Objective: Memory leaks, resource stability over time

5. **Volume Test** (30 minutes)
   - Ramp to 10,000 users (10 min)
   - Maintain high volume (20 min)
   - Objective: High throughput capabilities

6. **Scalability Test** (30 minutes)
   - Scale down to 5,000 (10 min)
   - Scale up to 15,000 (10 min)
   - Scale back down (10 min)
   - Objective: Progressive scaling behavior

7. **Recovery Test** (30 minutes)
   - Normal load at 3,000 (15 min)
   - Gradual ramp to zero (15 min)
   - Objective: Post-load recovery analysis

**Features:**
- Tests ALL 870 email accounts with password: `12345678`
- Login + Profile API endpoints
- Comprehensive metrics tracking (counters, rates, percentiles)
- Automatic HTML report: `load-test-report-4hour.html`
- Response time checks (< 3s for critical paths)
- Content-type validation
- Token extraction tracking
- Transaction grouping for better reporting

**Run with:**
```bash
npm run test:4hour
```

### Comprehensive 10-Minute Test (Quick Version)
**File**: `tests/comprehensive-10min-test.js`

A quick load testing suite covering key scenarios:
- **Phase 1: Load Test** (2 minutes) - Gradual ramp-up to 50 concurrent users
- **Phase 2: Stress Test** (3 minutes) - Increase load to 100 users and sustain
- **Phase 3: Spike Test** (3.5 minutes) - Sudden spike to 200 users, then recovery
- **Phase 4: Recovery Test** (1.5 minutes) - Gradual ramp-down to 0 users

**Features:**
- Tests 870 different user accounts with password: `12345678`
- Login + Profile API endpoints
- Automatic HTML report generation: `load-test-report.html`
- Comprehensive metrics and thresholds
- Performance checks (response times, error rates)

**Run with:**
```bash
npm run test:10min
```

### Access Token Test (Quick)
**File**: `tests/access-token-test.js`

Quick 30-second test for authentication:
- Login with email/password
- Extract and use access token
- Test protected profile endpoint
- Default: 5 VUs, 30s duration

All users use password: `12345678`

## Output Options

### HTML Report (Automatic)
Both comprehensive tests automatically generate detailed HTML reports:

#### 4-Hour Test Report
- **File**: `load-test-report-4hour.html` (created in project root)
- **Content**: Complete extended test metrics, graphs, and analysis
- **Duration**: 4 hours of data
- **Features**: 
  - Request duration percentiles (p50, p95, p99)
  - Success/failure rates by phase
  - Endpoint-specific metrics (Login, Profile)
  - Visual charts and graphs for each phase
  - Threshold pass/fail status
  - Phase-by-phase breakdown
  - Error rate analysis
  - Throughput analysis
  - Transaction grouping details

#### 10-Minute Test Report
- **File**: `load-test-report.html` (created in project root)
- **Content**: Quick test metrics and analysis
- **Duration**: 10 minutes of data
- **Features**: 
  - Request duration percentiles
  - Success/failure rates
  - Endpoint-specific metrics
  - Visual charts and graphs
  - Threshold pass/fail status

**Open reports in any web browser for detailed analysis.**

### Other Output Formats
- **Cloud**: Send results to k6 Cloud
- **InfluxDB**: Store results in InfluxDB
- **JSON**: Export results as JSON
- **CSV**: Export results as CSV

Example:
```bash
k6 run --out json=results.json tests/load-test.js
```

## Performance Metrics

k6 tracks various metrics including:
- Request duration
- Request rate
- Error rate
- HTTP status codes
- Data transferred
- Iteration duration

## Documentation

- [k6 Documentation](https://k6.io/docs/)
- [k6 JavaScript API](https://k6.io/docs/javascript-api/)


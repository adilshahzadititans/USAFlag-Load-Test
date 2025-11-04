# Large Scale Load Testing Guide

## Current Situation

You have **~400 real user accounts** available for testing.

## Key Question: Can you test with 10,000 users?

**Answer:** **No, not with realistic authentication** unless you create 10,000 accounts.

Here's why:
- k6 Virtual Users (VUs) need real credentials to authenticate
- With 400 accounts, you can only do **400 unique logins**
- Running 10,000 VUs with 400 accounts means **reusing credentials** (25x each)
- This causes:
  - Rate limiting (too many requests per account)
  - Unrealistic test patterns
  - Invalid results

## What You CAN Do with 400 Accounts

### Option 1: Test up to ~400 concurrent users ⭐ RECOMMENDED
```bash
# Test with up to 400 concurrent users (realistic load)
k6 run --vus 400 --duration 2m tests/access-token-test.js

# Or use the large-scale test with proper ramp-up
npm run test:large
```

### Option 2: Test server capacity beyond 400 users
For testing server capacity (not user authentication):
```bash
# Test with 1000 VUs reusing the same accounts
# This simulates high server load, not unique users
k6 run --vus 1000 --duration 2m tests/access-token-test.js
```

**Warning:** This will heavily reuse accounts and may hit rate limits, but shows server capacity under load.

### Option 3: Create more test accounts
To test 10,000 unique users, you need:
1. Create 10,000 test accounts in the system
2. Add all emails to `data/emails.js`
3. Run: `k6 run --vus 10000 --duration 2m tests/access-token-test.js`

## Recommended Testing Approach

### Phase 1: Baseline (Current)
- **5-10 VUs**: Verify everything works
- Duration: 30s
- Command: `npm test`

### Phase 2: Moderate Load
- **50-100 VUs**: With your 400 accounts
- Duration: 2-5 minutes
- Command: `k6 run --vus 100 --duration 2m tests/access-token-test.js`

### Phase 3: High Load
- **200-400 VUs**: Max realistic with your accounts
- Duration: 5-10 minutes
- Command: `k6 run --vus 400 --duration 5m tests/access-token-test.js`

### Phase 4: Stress Test
- **500-1000 VUs**: Server capacity (reusing accounts)
- Duration: 5-10 minutes
- Command: `k6 run --vus 1000 --duration 5m tests/access-token-test.js`
- **Watch for**: Rate limiting, degradation

### Phase 5: Ramp-up Test (Large Scale)
- **0→100→300→500 users**: Gradual ramp
- Duration: ~6 minutes
- Command: `npm run test:large`

## Understanding VUs vs Accounts

| VUs | Real Accounts Needed | What It Tests | Status |
|-----|---------------------|---------------|--------|
| 10 | 10 | Small load verification | ✅ Works |
| 100 | 100 | Moderate load | ✅ Works |
| 400 | 400 | High load with unique users | ✅ Works |
| 1000 | 400 | Server capacity (reusing) | ⚠️ Rate limits |
| 10000 | 10000 | Not possible without more accounts | ❌ Need accounts |

## Adding Your 400 Accounts

To use all your 400 accounts for testing:

1. **Option A: Add to `data/emails.js`** (recommended for small lists)
```javascript
export const TEST_EMAILS = [
  'MeganAllen0113@yopmail.com',
  'AlexisWright0115@yopmail.com',
  // ... add all 400 emails here
];
```

2. **Option B: Load from CSV** (for large lists)
```javascript
// data/emails.js
import papaparse from 'https://cdn.jsdelivr.net/npm/papaparse@5.4.1/papaparse.min.mjs';

const csvData = open('../data/accounts.csv');
const parsed = papaparse.parse(csvData);
const emails = parsed.data.map(row => row[0]).filter(Boolean);

export const TEST_EMAILS = emails;
export const PASSWORD = '12345678';
```

## Next Steps

1. **Add all 400 emails** to `data/emails.js`
2. **Start with 100 VUs**: Test moderate load
3. **Gradually increase**: 200 → 400 → 600 VUs
4. **Monitor for rate limits**: Watch for 429 errors
5. **Find your limit**: Discover max concurrent users before degradation

## Running Tests

```bash
# Quick test (5 users, 30s)
npm test

# Moderate load (100 users, 2 min)
k6 run --vus 100 --duration 2m tests/access-token-test.js

# Large scale (ramp up to 500)
npm run test:large

# Stress test (1000 users, 5 min) - may hit rate limits
k6 run --vus 1000 --duration 5m tests/access-token-test.js

# Custom scenario
k6 run --vus 250 --duration 10m tests/access-token-test.js
```

## Expected Results

With 400 accounts:
- **0-400 VUs**: Clean results, no rate limiting
- **400-800 VUs**: Some rate limiting, still usable
- **800+ VUs**: Heavy rate limiting, degraded performance

## Summary

✅ **You can test:** Up to 400-500 realistic concurrent users  
⚠️ **You can stress test:** 1000+ VUs to find server limits  
❌ **You can NOT:** Test 10,000 unique users without 10,000 accounts

**Recommendation:** Start with 100 users and gradually increase to find your API's limits!


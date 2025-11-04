# Quick Start Guide

## Run the 3-Hour Load Test ⭐ RECOMMENDED

### Simple Command
```bash
npm run test:3hour
```

### Direct k6 Command
```bash
k6 run tests/comprehensive-3hour-test.js
```

---

## What Happens When You Run It

1. ✅ Test runs for exactly **3 hours**
2. ✅ Tests all **7 scenarios**: Load, Stress, Spike, Endurance, Volume, Scalability, Recovery
3. ✅ Uses **870 email accounts** automatically
4. ✅ Generates **HTML report** automatically
5. ✅ Tracks **comprehensive metrics** throughout

---

## Report Location

After the test completes, open:
```
load-test-report-3hour.html
```

---

## Test Phases Overview

| Phase | Type | Duration | Max Users | Purpose |
|-------|------|----------|-----------|---------|
| 1 | Load | 20 min | 1,000 | Baseline performance |
| 2 | Stress | 40 min | 5,000 | Find breaking points |
| 3 | Spike | 20 min | 12,000 | Test recovery |
| 4 | Endurance | 1 hour | 8,000 | Check stability |
| 5 | Volume | 20 min | 10,000 | High throughput |
| 6 | Scalability | 20 min | **15,000** | Scaling behavior |
| 7 | Recovery | 20 min | 3,000 | Post-load analysis |

**Total: 3 hours**

---

## Alternative: 4-Hour Extended Test

Want even more thorough testing? Run the 4-hour version:
```bash
npm run test:4hour
```

Report: `load-test-report-4hour.html`

---

## What the Report Contains

✅ Request duration percentiles (p50, p95, p99)  
✅ Success/failure rates by phase  
✅ Endpoint-specific metrics (Login, Profile)  
✅ Visual charts and graphs  
✅ Threshold pass/fail status  
✅ Phase-by-phase breakdown  
✅ Error rate analysis  
✅ Throughput analysis  
✅ Transaction details  

---

## Test Accounts

- **Total:** 870 email addresses
- **Format:** Various@yopmail.com
- **Password:** 12345678 (all accounts)
- **Location:** `data/emails.js`

---

## API Endpoints Tested

1. **Login:** POST `/api/v1/token/access-token`
2. **Profile:** GET `/api/v1/profile/get-profile`

---

## Requirements Met

✅ Load testing (Phase 1)  
✅ Stress testing (Phase 2)  
✅ Spike testing (Phase 3)  
✅ Endurance testing (Phase 4)  
✅ Volume testing (Phase 5)  
✅ Scalability testing (Phase 6)  
✅ Recovery testing (Phase 7)  
✅ 4-hour duration  
✅ Automatic HTML report  
✅ Very detailed reporting  
✅ All 870 emails included  
✅ Based on working access-token-test.js  

---

## Important Notes

- Make sure you have stable internet connection
- The test will run for exactly 4 hours
- Do not close the terminal during test execution
- Report is generated automatically at the end
- Can be run at any time

---

## Need Help?

- See `README.md` for detailed documentation
- See `TEST_REPORT_GUIDE.md` for report structure details
- Quick test: `npm test` (30 seconds)


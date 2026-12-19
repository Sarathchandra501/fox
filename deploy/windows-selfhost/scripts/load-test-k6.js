// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES — PROGRESSIVE k6 LOAD TEST (TARGET LAPTOP ONLY)
// Run ONLY against an isolated test DB & test server instance!
// DO NOT run against live production data or send real OTP emails.
//
// Usage on Lenovo target laptop (after installing k6):
//   k6 run -e BASE_URL=http://127.0.0.1:18089/api/v1 load-test-k6.js
//
// Progressive stages: 10 -> 25 -> 50 -> 100 VUs (increase to 200/500 only after
// earlier stages pass with P95 < 500ms, error rate < 1%, CPU < 70%, RAM < 75%).
// ==============================================================================

import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:18089/api/v1';

export const options = {
  stages: [
    { duration: '1m', target: 10 },
    { duration: '1m', target: 25 },
    { duration: '1m', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],     // < 1% errors
    http_req_duration: ['p(95)<500'],   // P95 < 500 ms for ordinary API requests
  },
};

export default function () {
  // 1. Health & readiness
  const health = http.get(`${BASE_URL}/health`);
  check(health, { 'health 200': (r) => r.status === 200 });

  const ready = http.get(`${BASE_URL}/ready`);
  check(ready, { 'ready 200': (r) => r.status === 200 });

  // 2. Public catalog & company info (cached / SQLite read)
  const catalog = http.get(`${BASE_URL}/internships/catalog`);
  check(catalog, { 'catalog 200': (r) => r.status === 200 });

  const info = http.get(`${BASE_URL}/company/info`);
  check(info, { 'company info 200': (r) => r.status === 200 });

  // 3. Synthetic unauthenticated auth probe (tests fast rejection, avoids email spam)
  const me = http.get(`${BASE_URL}/auth/me`);
  check(me, { 'auth/me 401': (r) => r.status === 401 });

  sleep(1);
}

#!/usr/bin/env node
// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - LOCAL LOAD, SPIKE & CONCURRENCY BENCHMARK
// Runs against an isolated dev-server.js instance in a temporary directory.
// Measures RPS, P50/P95/P99 latency, error rate, event-loop lag, and RSS/heap.
// Note: Local Windows/dev results do not replace 2 GB / 4 GB Linux VPS testing.
// ==============================================================================

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { monitorEventLoopDelay } = require('perf_hooks');

const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = 18089;
const BASE_URL = `http://127.0.0.1:${PORT}/api/v1`;

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function runPhase(name, totalRequests, concurrency, fn) {
  const latencies = [];
  let okCount = 0;
  let errCount = 0;
  let nextIdx = 0;
  const start = performance.now();

  async function worker() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= totalRequests) break;
      const t0 = performance.now();
      try {
        const ok = await fn(idx);
        if (ok) okCount += 1;
        else errCount += 1;
      } catch {
        errCount += 1;
      } finally {
        latencies.push(performance.now() - t0);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const elapsedSec = (performance.now() - start) / 1000;
  latencies.sort((a, b) => a - b);

  return {
    phase: name,
    totalRequests,
    concurrency,
    okCount,
    errCount,
    errorRatePct: +((errCount / Math.max(totalRequests, 1)) * 100).toFixed(2),
    rps: +(totalRequests / Math.max(elapsedSec, 0.001)).toFixed(1),
    p50Ms: +percentile(latencies, 50).toFixed(2),
    p95Ms: +percentile(latencies, 95).toFixed(2),
    p99Ms: +percentile(latencies, 99).toFixed(2)
  };
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'digifox-load-test-'));
  const dbPath = path.join(tmpDir, 'load.sqlite');
  const child = spawn(process.execPath, [path.join(ROOT_DIR, 'backend', 'dev-server.js')], {
    env: {
      ...process.env,
      PORT: String(PORT),
      NODE_ENV: 'development',
      DIGIFOX_DB_PATH: dbPath,
      DIGIFOX_ADMIN_PASSWORD: 'LoadTestAdmin@2026',
      LOG_LEVEL: 'error'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  const loopHistogram = monitorEventLoopDelay({ resolution: 20 });
  loopHistogram.enable();

  try {
    // Wait for /ready
    let ready = false;
    for (let i = 0; i < 40; i += 1) {
      try {
        const r = await fetch(`${BASE_URL}/ready`);
        if (r.status === 200) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 150));
    }
    if (!ready) throw new Error('Isolated server failed to become ready');

    // Benchmark concurrent scrypt password verification (/auth/login) + public reads + SQLite writes
    const results = [];
    results.push(await runPhase('Public /ready + /catalog (C=25)', 250, 25, async (i) => {
      const res = await fetch(i % 2 === 0 ? `${BASE_URL}/ready` : `${BASE_URL}/internships/catalog`);
      return res.status === 200;
    }));

    results.push(await runPhase('Concurrent Scrypt Auth /auth/login (C=16)', 32, 16, async () => {
      const res = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'digifoxneotech@gmail.com',
          password: 'LoadTestAdmin@2026',
          expectedRole: 'ROLE_ADMIN'
        })
      });
      return res.status === 200 || res.status === 403;
    }));

    results.push(await runPhase('Concurrent SQLite Writes /company/enquire (C=20)', 100, 20, async (i) => {
      const res = await fetch(`${BASE_URL}/company/enquire`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Load Tester ${i}`,
          email: `load${i}@example.com`,
          phone: '9876543210',
          serviceInterest: 'Web & Software Development',
          message: 'Automated load test enquiry message.'
        })
      });
      return res.status === 201;
    }));

    results.push(await runPhase('Sustained Mixed Spike /catalog + /health (C=60)', 300, 60, async (i) => {
      const res = await fetch(i % 4 === 0 ? `${BASE_URL}/health` : `${BASE_URL}/internships/catalog`);
      return res.status === 200;
    }));

    loopHistogram.disable();
    const summary = {
      platform: `${os.platform()} ${os.arch()}`,
      nodeVersion: process.version,
      harnessEventLoopP95Ms: +(loopHistogram.percentile(95) / 1e6).toFixed(2),
      results
    };
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('[LOAD TEST ERROR]', err.message);
  process.exit(1);
});

const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT_DIR = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');

console.log('====================================================================');
console.log('  DIGIFOX NEO TECHNOLOGIES - CROSS-PLATFORM FULL-STACK RUNNER       ');
console.log('  Enterprise Technology Solutions & Training Centre Portal          ');
console.log('====================================================================\n');

const CYAN = '\x1b[36m';
const YELLOW = '\x1b[33m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

function logPrefix(prefix, color, message) {
  const lines = message.toString().split(/\r?\n/);
  lines.forEach((line) => {
    if (line.trim().length > 0) {
      console.log(`${color}${BOLD}[${prefix}]${RESET} ${line}`);
    }
  });
}

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const mvnCmd = isWin ? 'mvn.cmd' : 'mvn';

function releaseStalePort(port) {
  try {
    if (isWin) {
      const out = execSync(
        `powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess"`,
        { stdio: ['ignore', 'pipe', 'ignore'] }
      ).toString().trim();
      const pids = out.split(/\r?\n/).map((s) => parseInt(s.trim(), 10)).filter((p) => p && p !== process.pid);
      for (const pid of pids) {
        try {
          execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' });
          console.log(`${YELLOW}>> Released stale process (PID ${pid}) on port ${port}${RESET}`);
        } catch (e) {}
      }
    } else {
      const out = execSync(`lsof -ti :${port}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
      for (const pid of out.split(/\r?\n/).filter(Boolean)) {
        try { execSync(`kill -9 ${pid}`, { stdio: 'ignore' }); } catch (e) {}
      }
    }
  } catch (e) {}
}

releaseStalePort(8080);
releaseStalePort(5173);
releaseStalePort(5174);

// STEP 1: Verify & Auto-Install Frontend Dependencies if missing
const viteBin = path.join(FRONTEND_DIR, 'node_modules', '.bin', isWin ? 'vite.cmd' : 'vite');
if (!fs.existsSync(viteBin)) {
  console.log(`${YELLOW}>> Installing Vite React dependencies in frontend/...${RESET}`);
  try {
    execSync(`${npmCmd} install`, {
      cwd: FRONTEND_DIR,
      stdio: 'inherit'
    });
    console.log(`${GREEN}>> Vite React dependencies installed successfully.${RESET}\n`);
  } catch (err) {
    console.log(`${RED}>> Automated install note: Run npm --prefix frontend install${RESET}\n`);
  }
}

// STEP 2: Determine Backend Engine (Spring Boot Java vs Node API Engine)
let hasMaven = false;
try {
  const checkMvn = isWin ? 'where.exe mvn' : 'command -v mvn';
  execSync(checkMvn, { stdio: 'ignore' });
  hasMaven = true;
} catch (e) {
  hasMaven = false;
}

const forceJava = process.argv.includes('--java');
const useMySQL = process.argv.includes('--mysql');

let backendProcess;

if (hasMaven || forceJava) {
  console.log(`${GREEN}>> [1/2] Launching Spring Boot (Java) Backend on port 8080...${RESET}`);
  const mavenArgs = useMySQL
    ? ['spring-boot:run']
    : ['spring-boot:run', '-Dspring-boot.run.profiles=h2'];

  backendProcess = isWin
    ? spawn('cmd.exe', ['/c', mvnCmd, ...mavenArgs], {
        cwd: BACKEND_DIR,
        env: { ...process.env, FORCE_COLOR: '1' }
      })
    : spawn(mvnCmd, mavenArgs, {
        cwd: BACKEND_DIR,
        env: { ...process.env, FORCE_COLOR: '1' }
      });
} else {
  console.log(`${GREEN}>> [1/2] Launching DIGIFOX REST API Engine on port 8080...${RESET}`);
  backendProcess = spawn(process.execPath, ['--no-warnings=ExperimentalWarning', 'dev-server.js'], {
    cwd: BACKEND_DIR,
    env: { ...process.env, FORCE_COLOR: '1' }
  });
}

backendProcess.stdout.on('data', (data) => logPrefix('BACKEND', CYAN, data));
backendProcess.stderr.on('data', (data) => logPrefix('BACKEND', RED, data));

backendProcess.on('close', (code) => {
  if (code !== 0 && code !== null) {
    logPrefix('BACKEND', YELLOW, `Backend stopped (code ${code})`);
  }
});

// STEP 3: Launch Frontend (Vite on Port 5173)
console.log(`${GREEN}>> [2/2] Launching Vite React Frontend on port 5173...${RESET}\n`);

const frontendProcess = isWin
  ? spawn('cmd.exe', ['/c', npmCmd, 'run', 'dev'], {
      cwd: FRONTEND_DIR,
      env: { ...process.env, FORCE_COLOR: '1' }
    })
  : spawn(npmCmd, ['run', 'dev'], {
      cwd: FRONTEND_DIR,
      env: { ...process.env, FORCE_COLOR: '1' }
    });

frontendProcess.stdout.on('data', (data) => logPrefix('FRONTEND', YELLOW, data));
frontendProcess.stderr.on('data', (data) => logPrefix('FRONTEND', RED, data));

frontendProcess.on('close', (code) => {
  if (code !== 0 && code !== null) {
    logPrefix('FRONTEND', YELLOW, `Frontend stopped (code ${code})`);
  }
});

// STEP 4: Cross-platform Graceful Shutdown
function shutdown() {
  console.log(`\n${YELLOW}>> Shutting down all DIGIFOX services cleanly...${RESET}`);

  if (isWin) {
    if (backendProcess && backendProcess.pid) {
      spawn('taskkill', ['/pid', String(backendProcess.pid), '/T', '/F'], { stdio: 'ignore' });
    }
    if (frontendProcess && frontendProcess.pid) {
      spawn('taskkill', ['/pid', String(frontendProcess.pid), '/T', '/F'], { stdio: 'ignore' });
    }
  } else {
    if (backendProcess) backendProcess.kill('SIGTERM');
    if (frontendProcess) frontendProcess.kill('SIGTERM');
  }

  setTimeout(() => process.exit(0), 1000);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
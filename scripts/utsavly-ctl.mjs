import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RUNTIME_DIR = path.join(ROOT, '.runtime');
const PUBLIC_URL_FILE = path.join(RUNTIME_DIR, 'public-url.txt');

function loadEnvFile(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

const fileEnv = loadEnvFile(path.join(ROOT, '.env'));
const API_PORT = Number(process.env.PORT || fileEnv.PORT || 4000);
const WEB_PORT = Number(process.env.WEB_PORT || fileEnv.WEB_PORT || 3005);
const NGROK_DOMAIN = process.env.NGROK_DOMAIN || fileEnv.NGROK_DOMAIN || '';
const NGROK_BASIC_AUTH = process.env.NGROK_BASIC_AUTH || fileEnv.NGROK_BASIC_AUTH || '';

fs.mkdirSync(RUNTIME_DIR, { recursive: true });

function isPidAlive(pid) {
  if (!pid || Number.isNaN(Number(pid))) return false;
  try {
    process.kill(Number(pid), 0);
    return true;
  } catch {
    return false;
  }
}

function readPid(name) {
  const p = path.join(RUNTIME_DIR, `${name}.pid`);
  if (!fs.existsSync(p)) return null;
  const pid = Number(fs.readFileSync(p, 'utf8').trim());
  if (!isPidAlive(pid)) {
    fs.rmSync(p, { force: true });
    return null;
  }
  return pid;
}

function writePid(name, pid) {
  fs.writeFileSync(path.join(RUNTIME_DIR, `${name}.pid`), String(pid));
}

function isPortListening(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const sock = new net.Socket();
    sock.setTimeout(1000);
    sock.once('connect', () => {
      sock.destroy();
      resolve(true);
    });
    sock.once('error', () => resolve(false));
    sock.once('timeout', () => {
      sock.destroy();
      resolve(false);
    });
    sock.connect(port, host);
  });
}

async function waitForHttp(url, timeoutMs = 45000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function spawnDetached(name, cmd, args, cwd, extraEnv = {}) {
  const logOut = fs.openSync(path.join(RUNTIME_DIR, `${name}.log`), 'a');
  const child = spawn(cmd, args, {
    cwd,
    env: { ...process.env, ...fileEnv, ...extraEnv },
    detached: true,
    stdio: ['ignore', logOut, logOut],
    windowsHide: true,
  });
  child.unref();
  writePid(name, child.pid);
  return child.pid;
}

function checkPrerequisites() {
  if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
    throw new Error('Dependencies missing. Run: npm install --workspaces --include-workspace-root');
  }
  if (!fs.existsSync(path.join(ROOT, '.env'))) {
    throw new Error('.env file missing at repository root. Copy .env.example to .env first.');
  }
  if (!fs.existsSync(path.join(ROOT, 'apps/api/dist/src/main.js'))) {
    console.log('Building @utsavly/shared and @utsavly/api...');
    const r = spawnSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['run', 'build', '--workspace=@utsavly/shared'],
      { cwd: ROOT, stdio: 'inherit' },
    );
    if (r.status !== 0) throw new Error('Failed to build @utsavly/shared');
    const r2 = spawnSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['run', 'build', '--workspace=@utsavly/api'],
      { cwd: ROOT, stdio: 'inherit' },
    );
    if (r2.status !== 0) throw new Error('Failed to build @utsavly/api');
  }
  if (!fs.existsSync(path.join(ROOT, 'apps/web/.next'))) {
    console.log('Building @utsavly/web...');
    const r3 = spawnSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['run', 'build', '--workspace=@utsavly/web'],
      { cwd: ROOT, stdio: 'inherit' },
    );
    if (r3.status !== 0) throw new Error('Failed to build @utsavly/web');
  }
}

async function startLocal() {
  checkPrerequisites();

  const dbPortMatch = (fileEnv.DATABASE_URL || '').match(/:(\d+)\//);
  const dbPort = dbPortMatch ? Number(dbPortMatch[1]) : 5432;
  if (!(await isPortListening(dbPort))) {
    throw new Error(
      `PostgreSQL is not reachable on port ${dbPort}. Start Docker PostgreSQL first (e.g. docker compose up -d postgres).`,
    );
  }

  const existingApi = readPid('api') || (await isPortListening(API_PORT));
  if (existingApi) {
    console.log(`Backend API already running on port ${API_PORT}.`);
  } else {
    const baseCors = (process.env.CORS_ORIGINS || fileEnv.CORS_ORIGINS || '')
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    const mergedCors = Array.from(
      new Set([
        ...baseCors,
        `http://localhost:${WEB_PORT}`,
        `http://127.0.0.1:${WEB_PORT}`,
      ]),
    ).join(',');
    const pid = spawnDetached(
      'api',
      process.execPath,
      ['dist/src/main.js'],
      path.join(ROOT, 'apps/api'),
      {
        PORT: String(API_PORT),
        CORS_ORIGINS: mergedCors,
      },
    );
    console.log(`Starting NestJS API (PID ${pid}) on http://localhost:${API_PORT}/api/v1...`);
  }

  const healthRes = await waitForHttp(`http://127.0.0.1:${API_PORT}/api/v1/health`);
  const health = await healthRes.json();
  console.log(`Backend API & DB healthy: ${JSON.stringify(health)}`);

  const existingWeb = readPid('web') || (await isPortListening(WEB_PORT));
  if (existingWeb) {
    console.log(`Frontend Web already running on port ${WEB_PORT}.`);
  } else {
    const standaloneServer = path.join(ROOT, 'apps/web/.next/standalone/apps/web/server.js');
    if (fs.existsSync(standaloneServer)) {
      const standaloneWebDir = path.join(ROOT, 'apps/web/.next/standalone/apps/web');
      fs.cpSync(
        path.join(ROOT, 'apps/web/.next/static'),
        path.join(standaloneWebDir, '.next/static'),
        { recursive: true, force: true },
      );
      fs.cpSync(
        path.join(ROOT, 'apps/web/public'),
        path.join(standaloneWebDir, 'public'),
        { recursive: true, force: true },
      );
      const pid = spawnDetached(
        'web',
        process.execPath,
        [standaloneServer],
        standaloneWebDir,
        {
          NODE_ENV: 'production',
          HOSTNAME: '0.0.0.0',
          PORT: String(WEB_PORT),
          API_URL: `http://127.0.0.1:${API_PORT}`,
          INTERNAL_API_URL: `http://127.0.0.1:${API_PORT}`,
        },
      );
      console.log(`Starting Next.js Standalone Web (PID ${pid}) on http://localhost:${WEB_PORT}...`);
    } else {
      const nextBin = path.join(ROOT, 'node_modules/next/dist/bin/next');
      const pid = spawnDetached(
        'web',
        process.execPath,
        [nextBin, 'start', '-p', String(WEB_PORT)],
        path.join(ROOT, 'apps/web'),
        {
          NODE_ENV: 'production',
          API_URL: `http://127.0.0.1:${API_PORT}`,
          INTERNAL_API_URL: `http://127.0.0.1:${API_PORT}`,
        },
      );
      console.log(`Starting Next.js Web (PID ${pid}) on http://localhost:${WEB_PORT}...`);
    }
  }

  await waitForHttp(`http://127.0.0.1:${WEB_PORT}`);
  console.log(`Frontend Web ready: http://localhost:${WEB_PORT}`);
}

async function fetchNgrokHttpsUrl() {
  try {
    const res = await fetch('http://127.0.0.1:4040/api/tunnels');
    if (!res.ok) return null;
    const data = await res.json();
    const httpsTunnel = (data.tunnels || []).find(
      (t) =>
        typeof t.public_url === 'string' &&
        t.public_url.startsWith('https://') &&
        (!t.config?.addr || String(t.config.addr).includes(String(WEB_PORT))),
    );
    return httpsTunnel ? httpsTunnel.public_url : null;
  } catch {
    return null;
  }
}

function checkNgrokInstalled() {
  const probe = spawnSync('ngrok', ['version'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) {
    throw new Error(
      'ngrok CLI not found in PATH. Install ngrok (winget install ngrok.ngrok on Windows, brew install ngrok on macOS) and run: ngrok config add-authtoken <TOKEN>',
    );
  }
}

async function startNgrok() {
  checkNgrokInstalled();
  await startLocal();

  let activeUrl = await fetchNgrokHttpsUrl();
  if (activeUrl) {
    console.log(`ngrok tunnel already active: ${activeUrl}`);
  } else {
    const args = ['http', String(WEB_PORT), '--log=stdout'];
    if (NGROK_DOMAIN) args.push(`--url=${NGROK_DOMAIN}`);
    if (NGROK_BASIC_AUTH) args.push(`--basic-auth=${NGROK_BASIC_AUTH}`);

    const pid = spawnDetached('ngrok', 'ngrok', args, ROOT);
    console.log(`Starting ngrok tunnel (PID ${pid}) -> http://localhost:${WEB_PORT}...`);

    const deadline = Date.now() + 25000;
    while (Date.now() < deadline) {
      activeUrl = await fetchNgrokHttpsUrl();
      if (activeUrl) break;
      await new Promise((r) => setTimeout(r, 700));
    }

    if (!activeUrl) {
      const logTail = fs.existsSync(path.join(RUNTIME_DIR, 'ngrok.log'))
        ? fs.readFileSync(path.join(RUNTIME_DIR, 'ngrok.log'), 'utf8').slice(-600)
        : '';
      throw new Error(
        `ngrok failed to expose an HTTPS tunnel within 25s. Ensure your authtoken is configured (ngrok config add-authtoken <TOKEN>).\n${logTail}`,
      );
    }
  }

  fs.writeFileSync(PUBLIC_URL_FILE, `${activeUrl}\n`, 'utf8');
  console.log('');
  console.log('==========================================================');
  console.log('Utsavly Local + Public Tunnel Ready');
  console.log(`  Local Frontend : http://localhost:${WEB_PORT}`);
  console.log(`  Local Backend  : http://localhost:${API_PORT}/api/v1`);
  console.log(`  Public HTTPS   : ${activeUrl}`);
  console.log(`  Saved to       : .runtime/public-url.txt`);
  console.log('==========================================================');
}

async function showStatus() {
  let apiStatus = 'DOWN';
  try {
    const r = await fetch(`http://127.0.0.1:${API_PORT}/api/v1/health`);
    if (r.ok) apiStatus = 'UP';
  } catch {
    // down
  }

  let webStatus = 'DOWN';
  try {
    const r = await fetch(`http://127.0.0.1:${WEB_PORT}`);
    if (r.ok) webStatus = 'UP';
  } catch {
    // down
  }

  const activeUrl = await fetchNgrokHttpsUrl();
  if (activeUrl) {
    fs.writeFileSync(PUBLIC_URL_FILE, `${activeUrl}\n`, 'utf8');
  } else if (fs.existsSync(PUBLIC_URL_FILE)) {
    fs.rmSync(PUBLIC_URL_FILE, { force: true });
  }

  console.log(
    JSON.stringify(
      {
        frontend: { url: `http://localhost:${WEB_PORT}`, status: webStatus },
        backend: { url: `http://localhost:${API_PORT}/api/v1`, status: apiStatus },
        ngrok: {
          status: activeUrl ? 'UP' : 'DOWN',
          publicUrl: activeUrl,
        },
      },
      null,
      2,
    ),
  );
}

function killPidTree(pid) {
  if (!pid) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try {
      process.kill(-Number(pid), 'SIGTERM');
    } catch {
      try {
        process.kill(Number(pid), 'SIGTERM');
      } catch {
        // ignore
      }
    }
  }
}

function stopLocal() {
  for (const name of ['ngrok', 'web', 'api']) {
    const pid = readPid(name);
    if (pid) {
      killPidTree(pid);
      console.log(`Stopped ${name} (PID ${pid}).`);
    }
    const pidFile = path.join(RUNTIME_DIR, `${name}.pid`);
    if (fs.existsSync(pidFile)) fs.rmSync(pidFile, { force: true });
  }
  if (fs.existsSync(PUBLIC_URL_FILE)) {
    fs.rmSync(PUBLIC_URL_FILE, { force: true });
  }
  console.log('Utsavly local processes stopped and runtime public URL cleared.');
}

const cmd = process.argv[2] || 'status';
const hold = process.argv.includes('--hold');
(async () => {
  if (cmd === 'start') await startLocal();
  else if (cmd === 'ngrok') await startNgrok();
  else if (cmd === 'status') await showStatus();
  else if (cmd === 'stop') stopLocal();
  else {
    console.error(`Unknown command: ${cmd}. Use: start | ngrok | status | stop`);
    process.exit(1);
  }

  if (hold && (cmd === 'start' || cmd === 'ngrok')) {
    const cleanup = () => {
      stopLocal();
      process.exit(0);
    };
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    setInterval(() => {}, 60000);
  }
})().catch((err) => {
  console.error(`ERROR: ${err.message}`);
  process.exit(1);
});

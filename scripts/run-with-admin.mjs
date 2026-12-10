import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const mode = process.argv[2] === 'start' ? 'start' : 'dev';
const feDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const adminDir = path.resolve(feDir, '..', 'SART-AD-1-main');
const adminPort = Number(process.env.ADMIN_PORT || 3000);
const fePort = Number(process.env.PORT || 3005);

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function spawnNext(cwd, port, label) {
  const nextBin = path.join(cwd, 'node_modules', 'next', 'dist', 'bin', 'next');
  const child = spawn(process.execPath, [nextBin, mode, '-p', String(port)], {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, PORT: String(port) },
  });
  child.on('error', (err) => {
    console.error(`[${label}] failed to start:`, err.message);
  });
  return child;
}

async function main() {
  const children = [];

  const adminNextBin = path.join(adminDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  if (existsSync(adminNextBin)) {
    const alreadyRunning = await isPortOpen(adminPort);
    if (!alreadyRunning) {
      children.push(spawnNext(adminDir, adminPort, 'SART-AD-1-main'));
    }
  }

  const feChild = spawnNext(feDir, fePort, 'SART-FE-1-main');
  children.push(feChild);

  const shutdown = (signal) => {
    for (const child of children) {
      if (!child.killed) {
        try {
          child.kill(signal);
        } catch {
          // ignore cleanup error
        }
      }
    }
  };

  process.on('SIGINT', () => {
    shutdown('SIGINT');
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    shutdown('SIGTERM');
    process.exit(0);
  });

  feChild.on('exit', (code) => {
    shutdown('SIGTERM');
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

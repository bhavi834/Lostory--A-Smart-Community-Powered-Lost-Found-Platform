import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { describe, expect, inject, it } from 'vitest';

const serverEntry = fileURLToPath(new URL('../src/server.js', import.meta.url));

// Windows cannot deliver SIGTERM to a Node process (it is terminated outright), so this
// runs on Linux and macOS only, which includes CI and typical production hosts.
describe.skipIf(process.platform === 'win32')('graceful shutdown', () => {
  it('stops accepting connections, closes MongoDB and exits 0 on SIGTERM', async () => {
    const port = 20_000 + Math.floor(Math.random() * 20_000);
    const child = spawn(process.execPath, [serverEntry], {
      env: {
        ...process.env,
        NODE_ENV: 'development',
        PORT: String(port),
        MONGODB_URI: inject('mongoUri').replace(/\/\?/, '/lostory-shutdown?'),
      },
    });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));

    await expect.poll(() => output, { timeout: 15_000 }).toContain('listening');
    const health = await fetch(`http://127.0.0.1:${port}/api/health`);
    expect(health.status).toBe(200);

    child.kill('SIGTERM');
    const [code] = await once(child, 'exit');

    expect(code).toBe(0);
    expect(output).toContain('SIGTERM received, closing connections');
  });
});

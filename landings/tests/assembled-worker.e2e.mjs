import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import test from 'node:test';

const workerTimeoutMs = 30_000;

test(
  'assembled workers serve real app cold links and preserve product boundaries',
  { timeout: 90_000 },
  async (t) => {
    const myTop7 = await startWorker(t, 'wrangler.assembled-test.jsonc');

    for (const path of ['/app', '/login', '/space/work/top7']) {
      const response = await fetch(`${myTop7}${path}`);
      const html = await response.text();
      assert.equal(response.status, 200, path);
      assert.match(html, /<top7-root(?:\s|>)/, path);
      assert.match(response.headers.get('cache-control') || '', /no-store/);
      assert.match(response.headers.get('x-robots-tag') || '', /noindex/);
      await assertShellAssetsLoad(myTop7, html);
    }

    const directShell = await fetch(`${myTop7}/index.app.html`);
    assert.equal(directShell.status, 200);
    assert.match(await directShell.text(), /<top7-root(?:\s|>)/);
    assert.match(directShell.headers.get('cache-control') || '', /no-store/);
    assert.match(directShell.headers.get('x-robots-tag') || '', /noindex/);

    const unknown = await fetch(`${myTop7}/not-a-real-route`);
    assert.equal(unknown.status, 404);
    assert.match(unknown.headers.get('cache-control') || '', /no-store/);
    assert.match(unknown.headers.get('x-robots-tag') || '', /noindex/);

    const top7ForMe = await startWorker(t, 'wrangler.top7forme.jsonc');
    const secondaryHome = await fetch(
      `${top7ForMe}/?assembled-test=${Date.now()}`,
    );
    assert.equal(secondaryHome.status, 200);
    const secondaryHtml = await secondaryHome.text();
    assert.match(secondaryHtml, /top7for\.me/);
    await assertPublicAssetsLoad(top7ForMe, secondaryHtml);
    const robots = await fetch(`${top7ForMe}/robots.txt`);
    assert.equal(robots.status, 200);
    assert.match(await robots.text(), /Sitemap:/);

    for (const path of [
      '/app',
      '/people/person-1',
      '/members/member-1',
      '/nominations/nomination-1',
      '/methodology',
    ]) {
      const response = await fetch(`${top7ForMe}${path}`);
      assert.equal(response.status, 404, path);
      assert.match(response.headers.get('cache-control') || '', /no-store/);
    }
  },
);

async function assertShellAssetsLoad(origin, html) {
  const paths = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(
    (match) => match[1],
  );
  assert.ok(
    paths.some((path) => path.endsWith('.js')),
    'shell has JavaScript',
  );
  assert.ok(
    paths.some((path) => path.endsWith('.css')),
    'shell has CSS',
  );

  for (const path of new Set(paths)) {
    const response = await fetch(new URL(path, origin));
    assert.equal(response.status, 200, path);
    const contentType = response.headers.get('content-type') || '';
    assert.match(
      contentType,
      path.endsWith('.js') ? /javascript/ : /text\/css/,
    );
  }
}

async function assertPublicAssetsLoad(origin, html) {
  const stylesheet = html.match(/href="([^"]+\.css)"/)?.[1];
  assert.ok(stylesheet, 'public page has a stylesheet');
  const stylesheetResponse = await fetch(new URL(stylesheet, origin));
  assert.equal(stylesheetResponse.status, 200, stylesheet);
  assert.match(
    stylesheetResponse.headers.get('content-type') || '',
    /text\/css/,
  );

  const imageResponse = await fetch(
    `${origin}/images/sailing-team-mike-knibbs.jpg`,
  );
  assert.equal(imageResponse.status, 200);
  assert.match(imageResponse.headers.get('content-type') || '', /image\/jpeg/);
}

async function startWorker(t, config) {
  const port = await availablePort();
  const logs = [];
  const child = spawn(
    'pnpm',
    [
      'exec',
      'wrangler',
      'dev',
      '--local',
      '--config',
      config,
      '--ip',
      '127.0.0.1',
      '--port',
      String(port),
    ],
    {
      cwd: new URL('..', import.meta.url),
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  child.stdout.on('data', (chunk) => logs.push(chunk.toString()));
  child.stderr.on('data', (chunk) => logs.push(chunk.toString()));
  t.after(async () => {
    if (hasExited(child)) return;
    const exited = once(child, 'exit');
    killProcessGroup(child, 'SIGTERM');
    await Promise.race([
      exited,
      new Promise((resolve) => setTimeout(resolve, 5_000)),
    ]);
    if (!hasExited(child)) {
      killProcessGroup(child, 'SIGKILL');
      await exited;
    }
  });

  const origin = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + workerTimeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      assert.fail(
        `Worker ${config} exited ${child.exitCode}:\n${logs.join('')}`,
      );
    }
    try {
      const response = await fetch(origin);
      if (response.status > 0) return origin;
    } catch {
      // Wrangler has not opened its listener yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.fail(`Worker ${config} did not start:\n${logs.join('')}`);
}

function hasExited(child) {
  return child.exitCode !== null || child.signalCode !== null;
}

function killProcessGroup(child, signal) {
  try {
    process.kill(-child.pid, signal);
  } catch (error) {
    if (error?.code !== 'ESRCH') throw error;
  }
}

async function availablePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const port = address.port;
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return port;
}

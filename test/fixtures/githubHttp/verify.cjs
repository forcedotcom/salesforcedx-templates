/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
// Runs in a separate Node process: proxy environment, HOME, and TLS roots are process-wide.
const assert = require('node:assert/strict');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const Effect = require('effect/Effect');
const Stream = require('effect/Stream');
const Zip = require('effect/encoding/Zip');
const NodeFileSystem = require('@effect/platform-node/NodeFileSystem');
const { getGithub, githubHttpLayer } = require('../../../src/service/githubHttp');
const { extractGithubZip } = require('../../../src/service/extractGithubZip');
const { getRepoInfo, loadCustomTemplatesGitRepo } = require('../../../src/service/gitRepoUtils');

async function main() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'templates-http-'));
  process.env.HOME = root;
  const archive = Buffer.concat(
    await Stream.make(
      Zip.file('repo-main/large.bin', new Uint8Array(2 * 1024 * 1024), { method: 'Store' }),
      Zip.file('repo-main/last.txt', 'done')
    ).pipe(Stream.pipeThroughChannel(Zip.encode()), Stream.runCollect, Effect.runPromise)
  );
  const output = path.join(root, 'streamed');
  const counts = new Map();
  let streamingObserved = false;
  const server = https.createServer(
    {
      cert: await fs.readFile(path.join(__dirname, 'cert.pem')),
      key: await fs.readFile(path.join(__dirname, 'key.pem'))
    },
    (req, res) => {
      counts.set(req.url, (counts.get(req.url) ?? 0) + 1);
      assert.equal(req.headers['user-agent'], '@salesforce/templates');
      if (req.url === '/redirect' || req.url === '/loop') {
        res.writeHead(302, { location: req.url === '/loop' ? '/loop' : '/metadata' }).end();
      } else if (req.url === '/reset' && counts.get(req.url) < 3) {
        req.socket.destroy();
      } else if (req.url === '/broken') {
        res.write(archive.subarray(0, 1024 * 1024));
        setTimeout(() => res.destroy(), 50);
      } else if (['/missing', '/unauthorized', '/too-large'].includes(req.url)) {
        res.writeHead({ '/missing': 404, '/unauthorized': 401, '/too-large': 413 }[req.url]).end();
      } else if ((req.url === '/retry' && counts.get(req.url) < 3) || req.url === '/always') {
        res.writeHead(503).end();
      } else if (req.url === '/retry-after' && counts.get(req.url) < 2) {
        res.writeHead(429, { 'retry-after': '2' }).end();
      } else if (req.url === '/too-large-retry' && counts.get(req.url) < 2) {
        res.writeHead(413, { 'retry-after': '0' }).end();
      } else if (req.url === '/repos/fixture/invalid') {
        res.end('{"default_branch":42}');
      } else if (req.url === '/repos/fixture/bad-json') {
        res.end('not-json');
      } else if (req.url === '/metadata' || req.url === '/repos/fixture/name') {
        res.end('{"default_branch":"main"}');
      } else if (req.url === '/fixture/name/zip/main') {
        res.end(archive);
      } else if (req.url === '/archive') {
        res.write(archive.subarray(0, 1024 * 1024));
        (async () => {
          // Withhold the remainder until extraction writes a file. A buffered implementation fails.
          for (let attempt = 0; attempt < 200; attempt++) {
            const stat = await fs.stat(path.join(output, 'large.bin')).catch(() => undefined);
            if (stat?.size > 0) {
              streamingObserved = true;
              break;
            }
            await delay(10);
          }
          res.end(archive.subarray(1024 * 1024));
        })().catch((error) => res.destroy(error));
      } else {
        res.end('ok');
      }
    }
  );
  const tunnels = [];
  const sockets = new Set();
  const proxy = http.createServer();
  proxy.on('connect', (req, socket, head) => {
    tunnels.push(req.url);
    const upstream = net.connect(server.address().port, '127.0.0.1', () => {
      socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      upstream.write(head);
      socket.pipe(upstream).pipe(socket);
    });
    [socket, upstream].forEach((connection) => {
      sockets.add(connection);
      connection.on('close', () => sockets.delete(connection));
    });
    upstream.on('error', () => socket.destroy());
    socket.on('error', () => upstream.destroy());
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve));
  const proxyUrl = `http://127.0.0.1:${proxy.address().port}`;
  const proxyKeys = [
    'http_proxy',
    'HTTP_PROXY',
    'https_proxy',
    'HTTPS_PROXY',
    'all_proxy',
    'ALL_PROXY',
    'no_proxy',
    'NO_PROXY'
  ];
  const clearProxies = () =>
    proxyKeys.forEach((key) => {
      delete process.env[key];
    });
  clearProxies();
  process.env.https_proxy = proxyUrl;
  const run = (effect) =>
    effect.pipe(
      Effect.provide(githubHttpLayer),
      Effect.provide(NodeFileSystem.layer),
      Effect.scoped,
      Effect.runPromise
    );
  const requestUrl = (url) => run(getGithub(url).pipe(Effect.flatMap((response) => response.text)));
  const request = (endpoint) => requestUrl(`https://fixture.invalid${endpoint}`);
  const directUrl = `https://127.0.0.1:${server.address().port}/metadata`;
  try {
    assert.equal(await request('/redirect'), '{"default_branch":"main"}');
    for (const endpoint of ['/retry', '/reset']) {
      assert.equal(await request(endpoint), 'ok');
      assert.equal(counts.get(endpoint), 3);
    }
    for (const [endpoint, attempts] of [
      ['/missing', 1],
      ['/unauthorized', 1],
      ['/too-large', 1],
      ['/always', 3],
      ['/loop', 11]
    ]) {
      await assert.rejects(request(endpoint));
      assert.equal(counts.get(endpoint), attempts);
    }
    assert.equal(await request('/too-large-retry'), 'ok');
    assert.equal(counts.get('/too-large-retry'), 2);
    const start = performance.now();
    assert.equal(await request('/retry-after'), 'ok');
    assert.ok(performance.now() - start >= 1900, 'honor two-second Retry-After');
    assert.equal(counts.get('/retry-after'), 2);
    await run(
      getGithub('https://archive.invalid/archive').pipe(
        Effect.flatMap((response) => extractGithubZip(response.stream, output))
      )
    );
    assert.ok(streamingObserved, 'file written before response completed');
    assert.equal((await fs.stat(path.join(output, 'large.bin'))).size, 2 * 1024 * 1024);
    assert.equal(await fs.readFile(path.join(output, 'last.txt'), 'utf8'), 'done');
    await assert.rejects(
      run(
        getGithub('https://archive.invalid/broken').pipe(
          Effect.flatMap((response) => extractGithubZip(response.stream, path.join(root, 'broken')))
        )
      )
    );
    assert.equal(counts.get('/broken'), 1, 'never replay partial extraction');
    assert.equal((await getRepoInfo(new URL('https://github.com/fixture/name'))).branch, 'main');
    await assert.rejects(getRepoInfo(new URL('https://github.com/fixture/invalid')), /default branch/i);
    await assert.rejects(getRepoInfo(new URL('https://github.com/fixture/bad-json')), /default branch/i);
    const repo = new URL('https://github.com/fixture/name');
    const destination = await loadCustomTemplatesGitRepo(repo);
    assert.equal(await fs.readFile(path.join(destination, 'last.txt'), 'utf8'), 'done');
    const beforeCache = counts.get('/fixture/name/zip/main');
    await loadCustomTemplatesGitRepo(repo);
    assert.equal(counts.get('/fixture/name/zip/main'), beforeCache);
    await loadCustomTemplatesGitRepo(repo, true);
    assert.equal(counts.get('/fixture/name/zip/main'), beforeCache + 1);
    assert.ok(tunnels.includes('api.github.com:443'));
    assert.ok(tunnels.includes('codeload.github.com:443'));
    assert.ok(tunnels.includes('archive.invalid:443'));

    // Each call creates a new scoped dispatcher; inherited machine proxy settings are cleared.
    for (const env of [
      { ALL_PROXY: proxyUrl },
      { all_proxy: proxyUrl, ALL_PROXY: 'http://127.0.0.1:1' },
      { https_proxy: proxyUrl, HTTPS_PROXY: 'http://127.0.0.1:1', ALL_PROXY: 'http://127.0.0.1:1' },
      { http_proxy: proxyUrl, ALL_PROXY: 'http://127.0.0.1:1' },
      { http_proxy: proxyUrl, https_proxy: '', HTTPS_PROXY: 'http://127.0.0.1:1' },
      { ALL_PROXY: proxyUrl, no_proxy: '', NO_PROXY: '*' }
    ]) {
      clearProxies();
      Object.assign(process.env, env);
      const before = tunnels.length;
      assert.equal(await request('/metadata'), '{"default_branch":"main"}');
      assert.equal(tunnels.length, before + 1, JSON.stringify(env));
    }
    for (const env of [
      { all_proxy: '', ALL_PROXY: 'http://127.0.0.1:1' },
      { http_proxy: '', HTTP_PROXY: 'http://127.0.0.1:1', ALL_PROXY: 'http://127.0.0.1:1' },
      { ALL_PROXY: proxyUrl, no_proxy: '127.0.0.1' },
      { ALL_PROXY: proxyUrl, NO_PROXY: '127.0.0.1' }
    ]) {
      clearProxies();
      Object.assign(process.env, env);
      const before = tunnels.length;
      assert.equal(await requestUrl(directUrl), '{"default_branch":"main"}');
      assert.equal(tunnels.length, before, JSON.stringify(env));
    }
  } finally {
    sockets.forEach((socket) => socket.destroy());
    server.closeAllConnections();
    server.close();
    proxy.closeAllConnections();
    proxy.close();
    await fs.rm(root, { recursive: true, force: true });
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

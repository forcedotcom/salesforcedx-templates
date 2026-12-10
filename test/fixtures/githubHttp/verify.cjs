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
async function main() {
  const [Effect, Stream, Zip, NodeFileSystem, { getGithub, githubHttpLayer }, { extractGithubZip }, gitRepoUtils] =
    await Promise.all([
      import('effect/Effect'),
      import('effect/Stream'),
      import('effect/encoding/Zip'),
      import('@effect/platform-node/NodeFileSystem'),
      import('../../../lib/service/githubHttp.js'),
      import('../../../lib/service/extractGithubZip.js'),
      import('../../../lib/service/gitRepoUtils.js')
    ]);
  const { getRepoInfo, getStoragePathForCustomTemplates, loadCustomTemplatesGitRepo } = gitRepoUtils;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'templates-http-'));
  process.env.HOME = root;
  const archive = Buffer.concat(
    await Stream.make(
      Zip.file('repo-main/large.bin', new Uint8Array(2 * 1024 * 1024), { method: 'Store' }),
      Zip.file('repo-main/last.txt', 'done'),
      Zip.file('repo-main/templates/file', 'templates'),
      Zip.file('repo-main/my templates/file', 'spaces')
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
  const plainServer = http.createServer((req, res) => {
    assert.equal(req.headers['user-agent'], '@salesforce/templates');
    res.end('plain');
  });
  const forwarded = [];
  const proxy = http.createServer((req, res) => {
    const url = new URL(req.url);
    assert.equal(url.hostname, 'plain.invalid');
    forwarded.push(req.url);
    const upstream = http.request(
      {
        hostname: '127.0.0.1',
        port: plainServer.address().port,
        path: url.pathname,
        method: req.method,
        headers: req.headers
      },
      (response) => {
        res.writeHead(response.statusCode, response.headers);
        response.pipe(res);
      }
    );
    upstream.on('error', (error) => res.destroy(error));
    req.pipe(upstream);
  });
  const tlsProxy = https.createServer({
    cert: await fs.readFile(path.join(__dirname, 'cert.pem')),
    key: await fs.readFile(path.join(__dirname, 'key.pem'))
  });
  const tlsTunnels = [];
  const connect = (req, socket, head) => {
    tunnels.push(req.url);
    const upstream = net.connect(
      req.url === 'plain.invalid:80' ? plainServer.address().port : server.address().port,
      '127.0.0.1',
      () => {
        socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
        upstream.write(head);
        socket.pipe(upstream).pipe(socket);
      }
    );
    [socket, upstream].forEach((connection) => {
      sockets.add(connection);
      connection.on('close', () => sockets.delete(connection));
    });
    upstream.on('error', () => socket.destroy());
    socket.on('error', () => upstream.destroy());
  };
  proxy.on('connect', connect);
  tlsProxy.on('connect', (req, socket, head) => {
    tlsTunnels.push(req.url);
    connect(req, socket, head);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  await new Promise((resolve) => plainServer.listen(0, '127.0.0.1', resolve));
  await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve));
  await new Promise((resolve) => tlsProxy.listen(0, '127.0.0.1', resolve));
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
    assert.deepEqual(await getRepoInfo(new URL('https://github.com/fixture/name')), {
      username: 'fixture',
      name: 'name',
      branch: 'main',
      filePath: undefined
    });
    await assert.rejects(getRepoInfo(new URL('https://github.com/fixture/invalid')), /default branch/i);
    await assert.rejects(getRepoInfo(new URL('https://github.com/fixture/bad-json')), /default branch/i);
    const beforeInvalidUrls = forwarded.length + tunnels.length;
    for (const href of [
      'http://github.com/fixture/name',
      'https://example.com/fixture/name',
      'https://github.com/',
      'https://github.com/fixture',
      'https://github.com//name',
      'https://github.com/fixture/',
      'https://github.com/fixture/name/tree',
      'https://github.com/fixture/name/tree/',
      'https://github.com/fixture/name/blob/main',
      'https://github.com/fixture//tree/main',
      'https://github.com/fixture/name//main'
    ]) {
      await assert.rejects(getRepoInfo(new URL(href)), { _tag: 'GithubRepoError' });
      await assert.rejects(loadCustomTemplatesGitRepo(new URL(href)), { _tag: 'GithubRepoError' });
    }
    assert.equal(forwarded.length + tunnels.length, beforeInvalidUrls);

    for (const suffix of ['/tree/main', '/tree/main/']) {
      const beforeMetadata = counts.get('/repos/fixture/name');
      const selected = await loadCustomTemplatesGitRepo(new URL(`https://github.com/fixture/name${suffix}`), true);
      assert.equal(await fs.readFile(path.join(selected, 'last.txt'), 'utf8'), 'done');
      assert.equal(counts.get('/repos/fixture/name'), beforeMetadata, 'explicit branch skips metadata');
    }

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

    for (const [subtree, content] of [
      ['templates/', 'templates'],
      ['my%20templates', 'spaces'],
      ['my%20templates/', 'spaces']
    ]) {
      const selected = await loadCustomTemplatesGitRepo(
        new URL(`https://github.com/fixture/name/tree/main/${subtree}`),
        true
      );
      assert.deepEqual(await fs.readdir(selected), ['file']);
      assert.equal(await fs.readFile(path.join(selected, 'file'), 'utf8'), content);
    }
    for (const subtree of ['%2e%2e%2ftemplates', 'templates/%2e%2e%2fescape', '%', '%E0%A4']) {
      await assert.rejects(
        loadCustomTemplatesGitRepo(new URL(`https://github.com/fixture/name/tree/main/${subtree}`), true),
        { _tag: 'SchemaError' }
      );
    }

    clearProxies();
    // Fallback chooses raw settings, not the first URL that happens to validate.
    process.env.HTTPS_PROXY = proxyUrl;
    process.env.ALL_PROXY = proxyUrl;
    // Windows aliases environment keys case-insensitively: assign the malformed value last.
    process.env.https_proxy = 'not a url';
    const invalidRepo = new URL('https://github.com/fixture/name/tree/');
    await assert.rejects(getRepoInfo(invalidRepo), {
      _tag: 'GithubRepoError',
      message: `Invalid custom templates repository URL: ${invalidRepo.href}`
    });
    await assert.rejects(loadCustomTemplatesGitRepo(invalidRepo), {
      _tag: 'GithubRepoError',
      message: `Invalid custom templates repository URL: ${invalidRepo.href}`
    });
    const cacheOnly = new URL('https://github.com/fixture/cached');
    const beforeInvalidProxy = tunnels.length;
    assert.equal(await loadCustomTemplatesGitRepo(repo), destination);
    assert.equal(
      await loadCustomTemplatesGitRepo(cacheOnly, false, { existsSync: () => true }),
      getStoragePathForCustomTemplates(cacheOnly)
    );
    assert.equal(tunnels.length, beforeInvalidProxy);
    await assert.rejects(loadCustomTemplatesGitRepo(repo, true), (error) => {
      assert.equal(error._tag, 'GithubProxyError');
      assert.equal(error.message, 'Cannot configure GitHub HTTP proxy');
      assert.ok(error.cause instanceof Error, 'retain the external constructor failure as the typed error cause');
      return true;
    });

    // Scheme-less proxy addresses use the destination protocol, matching proxy-from-env 1.1.
    // Both HTTPS GitHub hosts must CONNECT through the local TLS proxy, not a plain HTTP proxy.
    const schemeLess = `127.0.0.1:${tlsProxy.address().port}`;
    for (const env of [
      { HTTPS_PROXY: schemeLess },
      { ALL_PROXY: schemeLess },
      { http_proxy: schemeLess },
      { http_proxy: schemeLess, https_proxy: '' }
    ]) {
      clearProxies();
      Object.assign(process.env, env);
      const beforeTls = tlsTunnels.length;
      const downloaded = await loadCustomTemplatesGitRepo(repo, true);
      assert.equal(await fs.readFile(path.join(downloaded, 'last.txt'), 'utf8'), 'done');
      assert.deepEqual(
        tlsTunnels.slice(beforeTls),
        ['api.github.com:443', 'codeload.github.com:443'],
        JSON.stringify(env)
      );
    }

    const schemeLessHttp = `127.0.0.1:${proxy.address().port}`;
    for (const env of [
      { HTTP_PROXY: schemeLessHttp },
      { ALL_PROXY: schemeLessHttp },
      ...(process.platform === 'win32'
        ? [{ HTTP_PROXY: 'http://127.0.0.1:1', http_proxy: schemeLessHttp }]
        : [{ http_proxy: schemeLessHttp, HTTP_PROXY: 'http://127.0.0.1:1' }])
    ]) {
      clearProxies();
      Object.assign(process.env, env);
      const beforeTls = tlsTunnels.length;
      const before = forwarded.length;
      assert.equal(await requestUrl('http://plain.invalid/metadata'), 'plain');
      assert.equal(forwarded.length, before + 1, JSON.stringify(env));
      assert.equal(tlsTunnels.length, beforeTls, 'HTTP destination uses a plain HTTP proxy');
    }

    // Each call creates a new scoped dispatcher; inherited machine proxy settings are cleared.
    for (const env of [
      { ALL_PROXY: proxyUrl },
      { http_proxy: proxyUrl, ALL_PROXY: 'http://127.0.0.1:1' },
      // POSIX preserves distinct case variants; Windows uses the last assignment for either spelling.
      ...(process.platform === 'win32'
        ? [
            { ALL_PROXY: 'http://127.0.0.1:1', all_proxy: proxyUrl },
            { HTTPS_PROXY: 'http://127.0.0.1:1', https_proxy: proxyUrl, ALL_PROXY: 'http://127.0.0.1:1' },
            { ALL_PROXY: proxyUrl, NO_PROXY: '*', no_proxy: '' }
          ]
        : [
            { all_proxy: proxyUrl, ALL_PROXY: 'http://127.0.0.1:1' },
            { https_proxy: proxyUrl, HTTPS_PROXY: 'http://127.0.0.1:1', ALL_PROXY: 'http://127.0.0.1:1' },
            { http_proxy: proxyUrl, https_proxy: '', HTTPS_PROXY: 'http://127.0.0.1:1' },
            { ALL_PROXY: proxyUrl, no_proxy: '', NO_PROXY: '*' }
          ])
    ]) {
      clearProxies();
      Object.assign(process.env, env);
      const before = tunnels.length;
      assert.equal(await request('/metadata'), '{"default_branch":"main"}');
      assert.equal(tunnels.length, before + 1, JSON.stringify(env));
    }
    for (const env of [
      ...(process.platform === 'win32'
        ? [
            { ALL_PROXY: 'http://127.0.0.1:1', all_proxy: '' },
            { HTTP_PROXY: 'http://127.0.0.1:1', http_proxy: '', ALL_PROXY: 'http://127.0.0.1:1' }
          ]
        : [
            { all_proxy: '', ALL_PROXY: 'http://127.0.0.1:1' },
            { http_proxy: '', HTTP_PROXY: 'http://127.0.0.1:1', ALL_PROXY: 'http://127.0.0.1:1' }
          ]),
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
    plainServer.closeAllConnections();
    plainServer.close();
    proxy.closeAllConnections();
    proxy.close();
    tlsProxy.closeAllConnections();
    tlsProxy.close();
    await fs.rm(root, { recursive: true, force: true });
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

import { test } from 'tap';
import Fastify from 'fastify';
import applinkPlugin from '../../src/plugins/heroku-applink.js';
import { build } from '../helper.js';

function invocationHeader() {
  const payload = {
    version: '1.0',
    requestId: 'req-1',
    orgId: '00D000000000001',
    orgDomainUrl: 'https://example.my.salesforce.com',
    apiVersion: '62.0',
    userContext: {
      userId: '005000000000001',
      username: 'user@example.com',
    },
    accessToken: 'token',
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}

async function protectedApp() {
  const app = Fastify();
  await app.register(applinkPlugin);
  app.get('/protected', async request => ({
    orgId: request.invocationContext.org.id,
    username: request.invocationContext.user.username,
  }));
  return app;
}

// Smoke test so `npm test` has something to run; add tests for your own routes alongside it.
test('GET /healthcheck responds OK', async t => {
  const app = await build(t);

  const response = await app.inject({ method: 'GET', url: '/healthcheck' });

  t.equal(response.statusCode, 200);
  t.equal(response.payload, 'OK');
});

test('a protected route rejects a missing x-client-context header', async t => {
  const app = await protectedApp();
  t.teardown(() => app.close());

  const response = await app.inject({ method: 'GET', url: '/protected' });

  t.equal(response.statusCode, 400);
  t.match(response.body, /x-client-context/);
});

test('a protected route reads the AppLink invocation context', async t => {
  const app = await protectedApp();
  t.teardown(() => app.close());

  const response = await app.inject({
    method: 'GET',
    url: '/protected',
    headers: { 'x-client-context': invocationHeader() },
  });

  t.equal(response.statusCode, 200);
  t.same(response.json(), {
    orgId: '00D000000000001',
    username: 'user@example.com',
  });
});

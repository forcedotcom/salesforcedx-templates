import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runApproval } from '../scripts/ai-auto-approve-run.mts';

const pull = {
  reviewDecision: null,
  isDraft: false,
  state: 'OPEN',
  baseRefName: 'main',
  headRefOid: 'abc123',
  author: { login: 'author' },
  headRepository: null,
  baseRepository: null
};
const event = {
  issue: { number: 997, pull_request: {} },
  comment: { body: '/ai-auto approve', user: { login: 'author' } }
};

const scenario = async (t, options = {}) => {
  const directory = await mkdtemp(join(tmpdir(), 'approval-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const eventPath = join(directory, 'event.json');
  await writeFile(eventPath, JSON.stringify(options.event ?? event));
  const requests = [];
  let pulls = 0;
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const method = init?.method ?? input.method ?? 'GET';
    const headers = new Headers(init?.headers ?? input.headers);
    assert.equal(headers.get('authorization'), 'token supplied-bot-token');
    requests.push({ url, method, body: init?.body });
    let body;
    let status = 200;
    let responseHeaders = { 'content-type': 'application/json' };
    if (url.pathname === '/graphql') {
      pulls++;
      body = {
        data: {
          repository: { pullRequest: pulls > 1 ? { ...pull, ...options.current } : { ...pull, ...options.pull } }
        }
      };
    } else if (url.pathname.includes('/memberships/')) {
      status = options.membership404 ? 404 : 200;
      body = { state: options.membership ?? 'active' };
    } else if (url.pathname.endsWith('/status')) {
      status = options.failure ? 500 : 200;
      body = { statuses: options.statuses ?? [{ state: 'success' }] };
    } else if (url.pathname.endsWith('/check-runs')) {
      body = { total_count: 1, check_runs: options.checks ?? [{ status: 'completed', conclusion: 'success' }] };
    } else if (url.pathname.endsWith('/reviews') && method === 'POST') {
      body = {};
    } else if (url.pathname.endsWith('/reviews')) {
      if (options.paginate && !url.searchParams.has('page')) {
        responseHeaders.link =
          '<https://api.github.com/repos/forcedotcom/templates/pulls/997/reviews?per_page=100&page=2>; rel="next"';
        body = [{ user: { login: 'other' }, state: 'APPROVED', commit_id: 'abc123' }];
      } else body = options.reviews ?? [];
    } else throw new Error(`Unexpected request ${method} ${url}`);
    const response = new Response(JSON.stringify(body), { status, headers: responseHeaders });
    Object.defineProperty(response, 'url', { value: url.href });
    return response;
  });
  const run = () =>
    runApproval({
      IDEE_GH_TOKEN: 'supplied-bot-token',
      GITHUB_TOKEN: 'wrong-token',
      GITHUB_EVENT_PATH: eventPath,
      GITHUB_REPOSITORY: 'forcedotcom/templates',
      ...options.environment
    });
  return { run, requests };
};
const writes = (requests) =>
  requests.filter(({ method, url }) => method === 'POST' && url.pathname.endsWith('/reviews'));

test('uses explicit bot auth, native status/checks, current head and typed review write', async (t) => {
  const { run, requests } = await scenario(t);
  assert.match(await run(), /^approved/);
  assert.equal(writes(requests).length, 1);
  assert.equal(JSON.parse(writes(requests)[0].body).commit_id, 'abc123');
  assert.equal(JSON.parse(writes(requests)[0].body).event, 'APPROVE');
  assert.equal(requests.filter(({ url }) => url.pathname === '/graphql').length, 2);
});

for (const [name, options] of Object.entries({
  'non PR event': { event: { ...event, issue: { number: 997 } } },
  'foreign event': { event: {} },
  'invalid command': { event: { ...event, comment: { ...event.comment, body: '/ai-auto approve please' } } },
  'non author': { pull: { author: { login: 'other' } } },
  closed: { pull: { state: 'CLOSED' } },
  draft: { pull: { isDraft: true } },
  'membership 404': { membership404: true },
  'pending membership': { membership: 'pending' },
  'failed CI': { statuses: [{ state: 'failure' }] },
  'pending check': { checks: [{ status: 'in_progress', conclusion: null }] },
  'empty CI': { statuses: [], checks: [] },
  'native bot review page two': {
    paginate: true,
    reviews: [{ user: { login: 'svc-idee-bot' }, state: 'APPROVED', commit_id: 'abc123' }]
  },
  'moved head': { current: { headRefOid: 'new-head' } },
  'closed during reads': { current: { state: 'CLOSED' } },
  'draft during reads': { current: { isDraft: true } },
  'changed author': { current: { author: { login: 'other' } } }
}))
  test(`no write: ${name}`, async (t) => {
    const { run, requests } = await scenario(t, options);
    assert.match(await run(), /^skip:/);
    assert.equal(writes(requests).length, 0);
    if (options.event) assert.equal(requests.length, 0);
    if (options.pull) assert.equal(requests.length, 1);
    if (options.membership || options.membership404) assert.equal(requests.length, 2);
    if (options.paginate) assert.ok(requests.some(({ url }) => url.searchParams.get('page') === '2'));
  });

for (const [name, options] of Object.entries({
  'API failure': { failure: true },
  'malformed event': { event: { issue: { number: '997' } } },
  'missing explicit token (no fallback)': { environment: { IDEE_GH_TOKEN: undefined } },
  'invalid repository': { environment: { GITHUB_REPOSITORY: 'bad/repo/extra' } }
}))
  test(`fails closed: ${name}`, async (t) => {
    const { run, requests } = await scenario(t, options);
    await assert.rejects(run());
    assert.equal(writes(requests).length, 0);
  });

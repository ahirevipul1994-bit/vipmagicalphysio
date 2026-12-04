import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/server/index.ts';

const origin = 'https://clinic.example.test';
const fakeSession = 'nf_jwt=test.session.signature';

test('owner endpoints reject unauthenticated requests and forbid caching', async () => {
  for (const resource of ['session', 'settings', 'content', 'enquiries', 'appointments', 'finance', 'audit']) {
    const response = await handler(new Request(`${origin}/api/owner/${resource}`));
    assert.equal(response.status, 401, resource);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
});

test('owner writes reject cross-origin browser requests before contacting Identity', async context => {
  const fetchCalls = context.mock.method(globalThis, 'fetch', async () => Response.json({}));
  const response = await handler(new Request(`${origin}/api/owner/settings`, {
    method: 'PUT', headers: { origin: 'https://other.example.test', cookie: fakeSession },
  }));
  assert.equal(response.status, 403);
  assert.equal(fetchCalls.mock.callCount(), 0);
});

test('a confirmed and invited non-owner cannot read any private page data', async context => {
  context.mock.method(globalThis, 'fetch', async () => Response.json({
    id: '65e8a0e8-2088-4fcf-8dd3-ca122c3baf44', email: 'different-user@example.test',
    confirmed_at: '2026-01-01T00:00:00Z', invited_at: '2026-01-01T00:00:00Z',
  }));
  const response = await handler(new Request(`${origin}/api/owner/audit`, { headers: { cookie: fakeSession } }));
  assert.equal(response.status, 403);
});

test('an expired or invalid Identity session cannot access the owner API', async context => {
  context.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }));
  const response = await handler(new Request(`${origin}/api/owner/session`, { headers: { cookie: fakeSession } }));
  assert.equal(response.status, 401);
});

test('public content does not accept unknown languages or write requests', async () => {
  const badLanguage = await handler(new Request(`${origin}/api/clinic/content?language=unknown`));
  const writeAttempt = await handler(new Request(`${origin}/api/clinic/content?language=en`, { method: 'PUT' }));
  assert.equal(badLanguage.status, 400);
  assert.equal(writeAttempt.status, 404);
});

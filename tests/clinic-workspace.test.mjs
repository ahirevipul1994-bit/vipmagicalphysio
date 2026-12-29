import assert from 'node:assert/strict';
import { test } from 'node:test';
import enquiries from '../netlify/functions/clinic-enquiries.mts';
import workspace from '../netlify/functions/clinic-workspace.mts';

const origin = 'https://clinic.example';
const request = (path, body, requestOrigin = origin) => new Request(`${origin}/api/clinic/${path}`, body === undefined ? undefined : {
  method: 'POST', body: JSON.stringify(body), headers: { origin: requestOrigin, 'content-type': 'application/json' },
});

test('clinic records cannot be requested anonymously', async () => {
  for (const resource of ['session', 'enquiries', 'appointments', 'finance', 'content', 'audit']) {
    const response = await workspace(request(`workspace?resource=${resource}`));
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
  }
});

test('trusted Identity roles control access; user metadata cannot grant it', async () => {
  const original = globalThis.netlifyIdentityContext;
  try {
    globalThis.netlifyIdentityContext = { user: { sub: 'test-user', user_metadata: { roles: ['owner'] } } };
    assert.equal((await workspace(request('workspace?resource=session'))).status, 403);
    globalThis.netlifyIdentityContext = { user: { sub: 'test-user', app_metadata: { roles: ['owner'] } } };
    const response = await workspace(request('workspace?resource=session'));
    assert.deepEqual(await response.json(), { authorized: true });
    assert.equal((await workspace(request('workspace?resource=settings', {}, 'https://other.example'))).status, 403);
  } finally {
    if (original === undefined) delete globalThis.netlifyIdentityContext;
    else globalThis.netlifyIdentityContext = original;
  }
});

test('public intake rejects cross-origin, malformed, and oversized submissions', async () => {
  const route = 'enquiries';
  assert.equal((await enquiries(request(route))).status, 405);
  assert.equal((await enquiries(request(route, {}, 'https://other.example'))).status, 403);
  assert.equal((await enquiries(request(route, {}))).status, 400);
  assert.equal((await enquiries(request(route, { message: 'x'.repeat(24_001) }))).status, 400);
});

test('public intake rejects a complete clinic booking request', async () => {
  const response = await enquiries(request('enquiries', {
    name: 'Test Patient',
    phone: '1234567890',
    kind: 'CLINIC',
    service: 'not-sure',
    consent: true,
    language: 'mr',
    idempotency_key: crypto.randomUUID(),
  }));
  assert.equal(response.status, 400);
});

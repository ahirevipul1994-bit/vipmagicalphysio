import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import handleRequest, { config } from '../netlify/server/index.ts';

const site = 'https://clinic.example';
const request = (path, options) => handleRequest(new Request(`${site}${path}`, options), {});

test('clinic API is scoped separately from the frontend', async () => {
  assert.equal(config.path, '/api/*');
  const response = await request('/api/not-found');
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('public requests and owner changes reject cross-origin submissions', async () => {
  for (const path of ['/api/enquiries', '/api/owner/appointments']) {
    const response = await request(path, {
      method: 'POST', headers: { Origin: 'https://unrelated.example', 'Content-Type': 'application/json' }, body: '{}',
    });
    assert.equal(response.status, 403);
  }
});

test('owner data is inaccessible without an Identity session', async () => {
  for (const path of ['session', 'enquiries', 'appointments', 'finance', 'content', 'audit']) {
    const response = await request(`/api/owner/${path}`);
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
});

test('online booking reports unavailable and never accepts enquiries without Turnstile', { skip: Boolean(process.env.TURNSTILE_SECRET_KEY) }, async () => {
  const availability = await request('/api/request-status');
  assert.deepEqual(await availability.json(), { enabled: false });
  const submission = await request('/api/enquiries', {
    method: 'POST', headers: { Origin: site, 'Content-Type': 'application/json' }, body: '{}',
  });
  assert.equal(submission.status, 503);
});

test('legacy redirects point to prerendered routes or the owner area', () => {
  const redirects = readFileSync(new URL('../web-static/_redirects', import.meta.url), 'utf8');
  const prerender = readFileSync(new URL('../scripts/prerender.mjs', import.meta.url), 'utf8');
  for (const line of redirects.trim().split('\n')) {
    const [source, target, status] = line.split(' ');
    assert.notEqual(source, target);
    assert.equal(status, '301');
    assert.ok(target === '/admin' || prerender.includes(`['${target}',`), `Unrecognized redirect target: ${target}`);
  }
});

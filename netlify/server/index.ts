import { createHmac } from 'node:crypto';
import { getDatabase } from '@netlify/database';
import { getUser } from '@netlify/identity';
import type { Config, Context } from '@netlify/server';

export const config: Config = { path: '/api/*' };

const languages = ['en', 'hi', 'mr'];
const kinds = ['GENERAL', 'CLINIC', 'HOME_VISIT', 'ONLINE'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const date = /^\d{4}-\d{2}-\d{2}$/;
const respond = (value: unknown, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
const reject = (error: string, status = 400) => respond({ error }, status);

class InvalidRequest extends Error {}

async function readObject(req: Request, limit: number): Promise<Record<string, unknown>> {
  const reader = req.body?.getReader();
  if (!reader) throw new InvalidRequest();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new InvalidRequest();
    }
    chunks.push(value);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {
    throw new InvalidRequest();
  }
  throw new InvalidRequest();
}

function text(body: Record<string, unknown>, key: string, max: number, min = 0) {
  const raw = body[key];
  if (raw != null && typeof raw !== 'string') throw new InvalidRequest();
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (value.length < min || value.length > max || value.includes('\0')) throw new InvalidRequest();
  return value;
}

function identifier(body: Record<string, unknown>, key: string) {
  const value = text(body, key, 36, 36);
  if (!uuid.test(value)) throw new InvalidRequest();
  return value;
}

async function submit(req: Request, context: Context, url: URL) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return reject('Online requests are currently unavailable. Please contact the clinic directly.', 503);
  const body = await readObject(req, 16384);
  const name = text(body, 'name', 100, 2);
  const phone = text(body, 'phone', 20, 10);
  const email = text(body, 'email', 254);
  const kind = text(body, 'kind', 20);
  const service = text(body, 'service', 100, 1);
  const locality = text(body, 'locality', 150);
  const message = text(body, 'message', 500);
  const language = text(body, 'language', 2);
  const source = text(body, 'source', 200);
  const preferredDate = text(body, 'preferred_date', 10) || null;
  const idempotencyKey = identifier(body, 'idempotency_key');
  const token = text(body, 'captcha_token', 2048, 1);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  if (!/^\+?[0-9 ()-]{10,20}$/.test(phone) || phone.replace(/\D/g, '').length < 10 ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || !kinds.includes(kind) ||
      !languages.includes(language) || body.consent !== true || body.website || (kind === 'HOME_VISIT' && !locality) ||
      (preferredDate && (!date.test(preferredDate) || preferredDate < today))) throw new InvalidRequest();

  const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret, response: token, remoteip: context.ip }), signal: AbortSignal.timeout(8000),
  });
  if (!verification.ok) return reject('Spam protection is temporarily unavailable.', 503);
  const verdict = await verification.json();
  if (verdict.success !== true || verdict.hostname !== url.hostname) return reject('Please complete the security check again.');

  const db = getDatabase();
  const [duplicate] = await db.sql`select id from vip52.enquiries where idempotency_key = ${idempotencyKey} and name = ${name} and phone = ${phone}`;
  if (duplicate) return respond({ reference: duplicate.id });
  const fingerprint = createHmac('sha256', secret).update(`vip52:requests:${today}:${context.ip}`).digest('hex');
  await db.sql`delete from vip52.submission_limits where day < ${today}::date`;
  const [attempt] = await db.sql`
    insert into vip52.submission_limits (day, fingerprint, count) values (${today}, ${fingerprint}, 1)
    on conflict (day, fingerprint) do update set count = vip52.submission_limits.count + 1
    where vip52.submission_limits.count < 10 returning count`;
  if (!attempt) return reject('Too many requests. Please try again later or contact the clinic.', 429);

  const [inserted] = await db.sql`
    insert into vip52.enquiries (name, phone, email, kind, service, locality, message, language, source, consent, preferred_date, idempotency_key)
    values (${name}, ${phone}, ${email}, ${kind}, ${service}, ${locality}, ${message}, ${language}, ${source}, true, ${preferredDate}, ${idempotencyKey})
    on conflict (idempotency_key) do nothing returning id`;
  if (inserted) return respond({ reference: inserted.id }, 201);
  const [existing] = await db.sql`select id from vip52.enquiries where idempotency_key = ${idempotencyKey} and name = ${name} and phone = ${phone}`;
  return existing ? respond({ reference: existing.id }) : reject('Start a new request before trying again.', 409);
}

export default async (req: Request, context: Context) => {
  const url = new URL(req.url);
  const { pathname } = url;
  const reads = req.method === 'GET';
  if (!reads && req.method !== 'POST') return reject('Method not allowed.', 405);
  if (!reads && (req.headers.get('origin') !== url.origin || req.headers.get('content-type')?.split(';')[0] !== 'application/json')) {
    return reject('Request origin or content type is not allowed.', 403);
  }

  try {
    if (reads && pathname === '/api/request-status') return respond({ enabled: Boolean(process.env.TURNSTILE_SECRET_KEY) });
    if (!reads && pathname === '/api/enquiries') return await submit(req, context, url);
    if (reads && pathname === '/api/settings') {
      const { sql } = getDatabase();
      const [row] = await sql`select value from vip52.settings where id = 1`;
      return respond(row?.value ?? {});
    }
    if (reads && pathname === '/api/content') {
      const { sql } = getDatabase();
      const language = url.searchParams.get('language');
      if (!language || !languages.includes(language)) throw new InvalidRequest();
      return respond(await sql`select * from vip52.content where language = ${language} and published`);
    }
    if (!pathname.startsWith('/api/owner/')) return reject('Not found.', 404);
    const user = await getUser();
    if (!user) return reject('Sign in to continue.', 401);
    if (!user.roles?.includes('owner')) return reject('Owner access is required.', 403);

    const resource = pathname.slice('/api/owner/'.length);
    if (reads && resource === 'session') return respond({ owner: true });
    const { sql } = getDatabase();
    if (reads) {
      switch (resource) {
        case 'enquiries': return respond(await sql`select * from vip52.enquiries order by created_at desc limit 1000`);
        case 'appointments': return respond(await sql`select * from vip52.appointments order by starts_at limit 1000`);
        case 'finance': return respond(await sql`select id, kind, amount_paise::float8 as amount_paise, description, occurred_at, created_at from vip52.finance order by occurred_at desc limit 1000`);
        case 'content': return respond(await sql`select * from vip52.content order by slug, language`);
        case 'audit': return respond(await sql`select * from vip52.audit order by created_at desc limit 100`);
        default: return reject('Not found.', 404);
      }
    }

    const body = await readObject(req, 256000);
    switch (resource) {
      case 'enquiries': {
        const id = identifier(body, 'id');
        const status = 'status' in body ? text(body, 'status', 24, 1) : null;
        const action = 'next_action' in body ? text(body, 'next_action', 1000) : null;
        const followUp = text(body, 'follow_up_at', 35) || null;
        const [saved] = await sql`update vip52.enquiries set status = coalesce(${status}, status), next_action = coalesce(${action}, next_action), follow_up_at = case when ${'follow_up_at' in body} then ${followUp}::timestamptz else follow_up_at end where id = ${id} returning id`;
        if (!saved) return reject('Enquiry not found.', 404);
        break;
      }
      case 'appointments': {
        const enquiry = identifier(body, 'enquiry_id');
        const starts = text(body, 'starts_at', 35, 1);
        const ends = text(body, 'ends_at', 35, 1);
        const kind = text(body, 'kind', 20);
        const status = text(body, 'status', 30);
        const notes = text(body, 'notes', 1000);
        if (body.id) {
          const id = identifier(body, 'id');
          const [saved] = await sql`update vip52.appointments set enquiry_id = ${enquiry}, starts_at = ${starts}, ends_at = ${ends}, kind = ${kind}, status = ${status}, notes = ${notes} where id = ${id} returning id`;
          if (!saved) return reject('Appointment not found.', 404);
        } else {
          await sql`insert into vip52.appointments (enquiry_id, starts_at, ends_at, kind, status, notes) values (${enquiry}, ${starts}, ${ends}, ${kind}, ${status}, ${notes})`;
        }
        break;
      }
      case 'finance': {
        const kind = text(body, 'kind', 20);
        const description = text(body, 'description', 500, 1);
        const occurred = text(body, 'occurred_at', 35, 1);
        const amount = body.amount_paise;
        if (typeof amount !== 'number' || !Number.isSafeInteger(amount)) throw new InvalidRequest();
        await sql`insert into vip52.finance (kind, amount_paise, description, occurred_at) values (${kind}, ${amount}, ${description}, ${occurred})`;
        break;
      }
      case 'content': {
        const slug = text(body, 'slug', 100, 1);
        const language = text(body, 'language', 2);
        const title = text(body, 'title', 200, 1);
        const content = text(body, 'body', 50000);
        if (typeof body.published !== 'boolean') throw new InvalidRequest();
        await sql`insert into vip52.content (slug, language, title, body, published) values (${slug}, ${language}, ${title}, ${content}, ${body.published}) on conflict (slug, language) do update set title = excluded.title, body = excluded.body, published = excluded.published`;
        break;
      }
      case 'settings': {
        const settings = Object.fromEntries(['name', 'founder', 'location', 'phone', 'whatsapp', 'email', 'hours', 'announcement', 'address', 'google', 'youtube', 'instagram'].map(key => [key, text(body, key, 500)]));
        settings.whatsapp = settings.whatsapp.replace(/\D/g, '');
        for (const key of ['google', 'youtube', 'instagram']) {
          if (settings[key] && !/^https:\/\/[^\s]+$/i.test(settings[key])) throw new InvalidRequest();
        }
        await sql`update vip52.settings set value = ${JSON.stringify(settings)}::jsonb where id = 1`;
        break;
      }
      default: return reject('Not found.', 404);
    }
    return respond({ saved: true });
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : null;
    if (code === '23P01') return reject('This appointment overlaps another confirmed appointment.', 409);
    if (error instanceof InvalidRequest || (typeof code === 'string' && /^(22|23)/.test(code))) return reject('Please check the values and try again.');
    console.error('Clinic API request failed', { route: pathname.split('/').slice(0, 4).join('/'), method: req.method });
    return reject('The service is temporarily unavailable. Please try again.', 503);
  }
};

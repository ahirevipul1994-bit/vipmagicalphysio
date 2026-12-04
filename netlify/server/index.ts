import type { Config } from '@netlify/server';
import { and, asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { appointmentStates, appointments, audit, content, enquiries, enquiryKinds, enquiryStates, finance, financeKinds, languages, settings } from '../../db/schema.ts';
import { checkOwner } from './owner-access.ts';

const clinicSettingsId = 1;
const isoTime = z.iso.datetime({ offset: true });
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
const phone = z.string().trim().regex(/^\+?[\d ()-]{7,25}$/).refine(value => /^\d{7,15}$/.test(value.replace(/\D/g, '')));
const contactEmail = z.union([z.literal(''), z.email().max(254)]);
const profileUrl = z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(500)]);
const contentEdit = z.strictObject({ slug, language: z.enum(languages), title: z.string().trim().max(160), body: z.string().max(12000), published: z.boolean() });
const settingsEdit = z.object({
  name: z.string().trim().min(1).max(120), founder: z.string().trim().min(1).max(100), location: z.string().trim().min(1).max(160),
  phone, whatsapp: z.string().trim().regex(/^\+?\d{7,15}$/).transform(value => value.replace(/^\+/, '')),
  email: contactEmail, hours: z.string().max(160), address: z.string().max(500), announcement: z.string().max(300),
  languages: z.array(z.string().max(30)).max(12), google: profileUrl.optional(), youtube: profileUrl.optional(), instagram: profileUrl.optional(),
});
const enquiryCreate = z.strictObject({
  name: z.string().trim().min(1).max(120), phone, kind: z.enum(enquiryKinds), language: z.enum(languages), source: z.enum(['PHONE', 'WHATSAPP']),
});
const enquiryEdit = z.strictObject({
  status: z.enum(enquiryStates).optional(), next_action: z.string().max(500).optional(), follow_up_at: isoTime.nullable().optional(),
}).refine(value => Object.keys(value).length > 0);
const appointmentEdit = z.strictObject({
  enquiry_id: z.uuid(), starts_at: isoTime, ends_at: isoTime, kind: z.enum(enquiryKinds), status: z.enum(appointmentStates), notes: z.string().max(1000),
}).refine(value => Date.parse(value.ends_at) > Date.parse(value.starts_at));
const financeCreate = z.strictObject({
  kind: z.enum(financeKinds), amount_paise: z.number().int().positive().max(2147483647), description: z.string().trim().min(1).max(300), occurred_at: z.iso.date(),
});

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

async function readBody<Schema extends z.ZodType>(request: Request, schema: Schema): Promise<z.output<Schema>> {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) throw json({ error: 'Send JSON.' }, 415);
  const reader = request.body?.getReader();
  if (!reader) throw json({ error: 'Enter valid values and try again.' }, 400);
  const decoder = new TextDecoder();
  let body = '', length = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    length += chunk.value.byteLength;
    if (length > 65536) { await reader.cancel(); throw json({ error: 'The request is too large.' }, 413); }
    body += decoder.decode(chunk.value, { stream: true });
  }
  let data: unknown;
  try { data = JSON.parse(body + decoder.decode()); }
  catch { throw json({ error: 'Enter valid values and try again.' }, 400); }
  const result = schema.safeParse(data);
  if (!result.success) throw json({ error: 'Enter valid values and try again.' }, 400);
  return result.data;
}

const readSettings = async () => (await db.select({ value: settings.value }).from(settings).where(eq(settings.id, clinicSettingsId)))[0]?.value ?? {};
const notFound = () => json({ error: 'Record not found.' }, 404);

export default async function handler(request: Request) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '');
  const method = request.method;

  try {
    if (path === '/api/clinic/settings' && method === 'GET') return json(await readSettings());
    if (path === '/api/clinic/content' && method === 'GET') {
      const lang = z.enum(languages).safeParse(url.searchParams.get('language'));
      if (!lang.success) return json({ error: 'Choose a supported language.' }, 400);
      return json(await db.select().from(content).where(and(eq(content.language, lang.data), eq(content.published, true))));
    }
    if (!path.startsWith('/api/owner/')) return notFound();
    if (method !== 'GET' && request.headers.get('origin') !== url.origin) return json({ error: 'Request not allowed.' }, 403);

    const owner = await checkOwner(request);
    if (owner === 401) return json({ error: 'Please sign in.' }, 401);
    if (owner === 403) return json({ error: 'This account does not have owner access.' }, 403);
    const [resource, recordId, extra] = path.slice('/api/owner/'.length).split('/');
    if (extra || (recordId && !z.uuid().safeParse(recordId).success)) return notFound();

    if (method === 'GET' && !recordId) {
      switch (resource) {
        case 'session': return json({ owner: true });
        case 'settings': return json(await readSettings());
        case 'content': return json(await db.select().from(content));
        case 'enquiries': return json(await db.select().from(enquiries).orderBy(desc(enquiries.created_at)).limit(1000));
        case 'appointments': return json(await db.select().from(appointments).orderBy(desc(appointments.starts_at)).limit(1000));
        case 'finance': return json(await db.select().from(finance).orderBy(desc(finance.occurred_at)).limit(1000));
        case 'audit': return json(await db.select({ id: audit.id, action: audit.action, entity: audit.entity, created_at: audit.created_at }).from(audit).orderBy(desc(audit.created_at)).limit(100));
      }
    }

    const log = (action: string) => ({ actor_id: owner.id, action, entity: resource });
    if (resource === 'enquiries' && method === 'POST' && !recordId) {
      const data = await readBody(request, enquiryCreate);
      await db.transaction(async tx => {
        await tx.insert(enquiries).values({ ...data, service: 'Not specified' });
        await tx.insert(audit).values(log('create'));
      });
      return json({ saved: true }, 201);
    }
    if (resource === 'enquiries' && method === 'PATCH' && recordId) {
      const data = await readBody(request, enquiryEdit);
      const updated = await db.transaction(async tx => {
        const [record] = await tx.update(enquiries).set(data).where(eq(enquiries.id, recordId)).returning({ id: enquiries.id });
        if (record) await tx.insert(audit).values(log('update'));
        return record;
      });
      return updated ? json({ saved: true }) : notFound();
    }
    if (resource === 'appointments' && (method === 'POST' && !recordId || method === 'PUT' && recordId)) {
      const data = await readBody(request, appointmentEdit);
      if (!(await db.select({ id: enquiries.id }).from(enquiries).where(eq(enquiries.id, data.enquiry_id))).length) return json({ error: 'Choose an existing enquiry.' }, 400);
      if (recordId) {
        const updated = await db.transaction(async tx => {
          const [record] = await tx.update(appointments).set(data).where(eq(appointments.id, recordId)).returning({ id: appointments.id });
          if (record) await tx.insert(audit).values(log('update'));
          return record;
        });
        return updated ? json({ saved: true }) : notFound();
      }
      await db.transaction(async tx => {
        await tx.insert(appointments).values(data);
        await tx.insert(audit).values(log('create'));
      });
      return json({ saved: true }, 201);
    }
    if (resource === 'finance' && method === 'POST' && !recordId) {
      const data = await readBody(request, financeCreate);
      await db.transaction(async tx => {
        await tx.insert(finance).values(data);
        await tx.insert(audit).values(log('create'));
      });
      return json({ saved: true }, 201);
    }
    if (resource === 'content' && method === 'PUT' && !recordId) {
      const data = await readBody(request, contentEdit);
      await db.transaction(async tx => {
        await tx.insert(content).values(data).onConflictDoUpdate({ target: [content.slug, content.language], set: data });
        await tx.insert(audit).values(log(data.published ? 'publish' : 'save draft'));
      });
      return json({ saved: true });
    }
    if (resource === 'settings' && method === 'PUT' && !recordId) {
      const value = await readBody(request, settingsEdit);
      await db.transaction(async tx => {
        await tx.insert(settings).values({ id: clinicSettingsId, value }).onConflictDoUpdate({ target: settings.id, set: { value } });
        await tx.insert(audit).values(log('update'));
      });
      return json({ saved: true });
    }
    return notFound();
  } catch (error) {
    if (error instanceof Response) return error;
    return json({ error: 'The clinic workspace is temporarily unavailable. Try again shortly.' }, 503);
  }
}

export const config: Config = { path: ['/api/clinic/*', '/api/owner/*'] };

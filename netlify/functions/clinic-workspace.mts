import type { Config } from '@netlify/functions';
import { getUser } from '@netlify/identity';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { database, kinds, languages, readJson, reply, sameOriginJson } from '../workspace.mts';

const datetime = z.iso.datetime({ offset: true });
const patchEnquiry = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'APPOINTMENT_REQUESTED', 'CLOSED']).optional(),
  next_action: z.string().max(1000).optional(), follow_up_at: datetime.nullable().optional(),
});
const appointment = z.object({
  enquiry_id: z.uuid(), starts_at: datetime, ends_at: datetime, kind: z.enum(kinds),
  status: z.enum(['REQUESTED', 'PENDING_CONFIRMATION', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']), notes: z.string().max(2000),
}).refine(input => Date.parse(input.ends_at) > Date.parse(input.starts_at));
const finance = z.object({
  kind: z.enum(['PAYMENT', 'EXPENSE']), amount_paise: z.int().positive(), description: z.string().trim().min(1).max(1000), occurred_at: datetime,
});
const content = z.object({
  slug: z.string().max(100).regex(/^[a-z0-9-]+$/), language: z.enum(languages),
  title: z.string().max(200), body: z.string().max(12_000), published: z.boolean(),
});
const text = z.string().max(400);
const publicLink = z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(500)]);
const phoneNumber = z.string().regex(/^(?:\+?[0-9 ()-]{7,25})?$/);
const settings = z.object({
  name: text, founder: text, location: text, phone: phoneNumber,
  whatsapp: phoneNumber, email: z.union([z.literal(''), z.email().max(160)]), hours: text, announcement: text,
  languages: z.array(z.string().max(40)).max(12), address: text,
  google: publicLink.optional(), youtube: publicLink.optional(), instagram: publicLink.optional(),
});

export default async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const collection = params.get('resource') ?? '';
  const language = params.get('language');
  const isPublic = request.method === 'GET' && (collection === 'settings' || (collection === 'content' && z.enum(languages).safeParse(language).success));
  if (!isPublic) {
    const user = await getUser();
    if (!user) return reply({ error: 'Sign in to the owner workspace.' }, 401);
    if (!user.roles?.some(role => role === 'owner' || role === 'admin')) return reply({ error: 'This account does not have clinic owner access.' }, 403);
    if (request.method === 'GET' && collection === 'session') return reply({ authorized: true });
  }
  if (!['enquiries', 'appointments', 'finance', 'content', 'settings', 'audit'].includes(collection)) return reply({ error: 'Not found.' }, 404);
  if (request.method !== 'GET') {
    if (request.method !== 'POST' || collection === 'audit') return reply({ error: 'Method not allowed.' }, 405);
    if (!sameOriginJson(request)) return reply({ error: 'Request not permitted.' }, 403);
  }
  try {
    const db = database();
    if (request.method === 'GET') {
      if (collection === 'settings') {
        const [record] = await db.sql`SELECT payload FROM clinic_workspace_records WHERE collection = 'settings' AND id = 'clinic'`;
        return reply(record?.payload ?? {});
      }
      const rows = await db.sql`SELECT id, created_at, payload FROM clinic_workspace_records
        WHERE collection = ${collection} AND (${!isPublic} OR (payload->>'language' = ${language} AND payload->'published' = 'true'::jsonb))
        ORDER BY CASE WHEN collection = 'appointments' THEN (payload->>'starts_at')::timestamptz END ASC,
          CASE WHEN collection = 'finance' THEN (payload->>'occurred_at')::timestamptz END DESC, created_at DESC
        LIMIT ${collection === 'audit' ? 100 : 1000}`;
      return reply(rows.map(row => ({ ...row.payload, id: row.id, created_at: row.created_at })));
    }
    const input = await readJson(request);
    const providedId = params.get('id');
    const schema = { enquiries: patchEnquiry, appointments: appointment, finance, content, settings }[collection];
    const parsed = schema?.safeParse(input);
    if (!parsed?.success || ((collection === 'enquiries' || providedId !== null) && !z.uuid().safeParse(providedId).success)) {
      return reply({ error: 'Check the fields and try again.' }, 400);
    }
    const value = parsed.data;
    const isClinicAppointment = collection === 'appointments' && 'kind' in value && value.kind === 'CLINIC';
    if (isClinicAppointment && !providedId) {
      return reply({ error: 'Clinic OPD booking is unavailable.' }, 400);
    }
    const actualId = collection === 'settings' ? 'clinic' : 'slug' in value ? `${value.slug}:${value.language}` : providedId ?? randomUUID();
    const updateExisting = collection === 'enquiries' || (collection === 'appointments' && providedId !== null);
    const payload = JSON.stringify(value);
    const event = JSON.stringify({ action: updateExisting ? 'Updated' : collection === 'settings' || collection === 'content' ? 'Saved' : 'Created', entity: collection });
    const auditId = randomUUID();
    const linkedEnquiry = 'enquiry_id' in value ? value.enquiry_id : null;
    const rows = updateExisting
      ? await db.sql`WITH saved AS (
          UPDATE clinic_workspace_records SET payload = payload || ${payload}::jsonb WHERE collection = ${collection} AND id = ${actualId}
          AND (NOT ${isClinicAppointment}::boolean OR payload->>'kind' = 'CLINIC')
          AND (${linkedEnquiry}::text IS NULL OR EXISTS (SELECT 1 FROM clinic_workspace_records WHERE collection = 'enquiries' AND id = ${linkedEnquiry})) RETURNING id
        ) INSERT INTO clinic_workspace_records (collection, id, payload) SELECT 'audit', ${auditId}, ${event}::jsonb FROM saved RETURNING id`
      : await db.sql`WITH saved AS (
          INSERT INTO clinic_workspace_records (collection, id, payload) SELECT ${collection}, ${actualId}, ${payload}::jsonb
          WHERE ${linkedEnquiry}::text IS NULL OR EXISTS (SELECT 1 FROM clinic_workspace_records WHERE collection = 'enquiries' AND id = ${linkedEnquiry})
          ON CONFLICT (collection, id) DO UPDATE SET payload = excluded.payload RETURNING id
        ) INSERT INTO clinic_workspace_records (collection, id, payload) SELECT 'audit', ${auditId}, ${event}::jsonb FROM saved RETURNING id`;
    return rows.length ? reply({ saved: true }) : reply({ error: 'The record or linked enquiry was not found.' }, 404);
  } catch {
    return reply({ error: 'The workspace is temporarily unavailable. Please try again.' }, 503);
  }
};

export const config: Config = { path: '/api/clinic/workspace' };

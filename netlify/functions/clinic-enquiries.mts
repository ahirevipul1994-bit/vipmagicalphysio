import type { Config } from '@netlify/functions';
import { z } from 'zod';
import { database, languages, readJson, reply, sameOriginJson } from '../workspace.mts';

const enquiry = z.object({
  name: z.string().trim().min(2).max(120), phone: z.string().trim().regex(/^\+?[0-9 ()-]{10,20}$/).refine(phone => phone.replace(/\D/g, '').length >= 10),
  email: z.email().max(160).optional(), kind: z.enum(['GENERAL', 'HOME_VISIT', 'ONLINE']), service: z.string().max(100),
  preferred_date: z.iso.date().optional(), locality: z.string().trim().max(160).optional(),
  message: z.string().max(500).optional(), consent: z.literal(true), language: z.enum(languages),
  idempotency_key: z.uuid(), website: z.literal('').optional(), source: z.string().max(200).optional(),
}).refine(input => input.kind !== 'HOME_VISIT' || input.locality);

export default async (request: Request) => {
  if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405);
  if (!sameOriginJson(request)) return reply({ error: 'Request not permitted.' }, 403);
  const parsed = enquiry.safeParse(await readJson(request));
  if (!parsed.success) return reply({ error: 'Check your contact and appointment details and try again.' }, 400);
  const { idempotency_key: id, website: _website, ...input } = parsed.data;
  const reference = `VIP-${id.replaceAll('-', '').slice(0, 12).toUpperCase()}`;
  try {
    const db = database();
    await db.sql`INSERT INTO clinic_workspace_records (collection, id, payload)
      VALUES ('enquiries', ${id}, ${JSON.stringify({ ...input, reference, status: 'NEW', next_action: '', follow_up_at: null })}::jsonb)
      ON CONFLICT (collection, id) DO NOTHING`;
    return reply({ reference });
  } catch {
    return reply({ error: 'Your request could not be saved. Please try again or contact the clinic directly.' }, 503);
  }
};

export const config: Config = { path: '/api/clinic/enquiries', rateLimit: { windowLimit: 8, windowSize: 60, aggregateBy: 'ip' } };

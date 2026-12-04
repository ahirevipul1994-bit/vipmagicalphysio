import { sql } from 'drizzle-orm';
import { boolean, check, date, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const languages = ['en', 'hi', 'mr'] as const;
export const enquiryKinds = ['GENERAL', 'CLINIC', 'HOME_VISIT', 'ONLINE'] as const;
export const enquiryStates = ['NEW', 'CONTACTED', 'APPOINTMENT_REQUESTED', 'CLOSED'] as const;
export const appointmentStates = ['REQUESTED', 'PENDING_CONFIRMATION', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'] as const;
export const financeKinds = ['PAYMENT', 'EXPENSE'] as const;

export const language = pgEnum('clinic_language', languages);
export const enquiryKind = pgEnum('clinic_enquiry_kind', enquiryKinds);
export const enquiryStatus = pgEnum('clinic_enquiry_status', enquiryStates);
export const appointmentStatus = pgEnum('clinic_appointment_status', appointmentStates);
export const financeKind = pgEnum('clinic_finance_kind', financeKinds);
const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'string' });

export const enquiries = pgTable('clinic_enquiries', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  kind: enquiryKind('kind').notNull(),
  service: text('service').notNull(),
  language: language('language').notNull(),
  source: text('source').notNull(),
  status: enquiryStatus('status').default('NEW').notNull(),
  next_action: text('next_action').default('').notNull(),
  follow_up_at: instant('follow_up_at'),
  created_at: instant('created_at').defaultNow().notNull(),
});

export const appointments = pgTable('clinic_appointments', {
  id: uuid('id').defaultRandom().primaryKey(),
  enquiry_id: uuid('enquiry_id').references(() => enquiries.id).notNull(),
  starts_at: instant('starts_at').notNull(),
  ends_at: instant('ends_at').notNull(),
  kind: enquiryKind('kind').notNull(),
  status: appointmentStatus('status').notNull(),
  notes: text('notes').notNull(),
  created_at: instant('created_at').defaultNow().notNull(),
}, table => [check('clinic_appointment_dates', sql`${table.ends_at} > ${table.starts_at}`)]);

export const finance = pgTable('clinic_finance', {
  id: uuid('id').defaultRandom().primaryKey(),
  kind: financeKind('kind').notNull(),
  amount_paise: integer('amount_paise').notNull(),
  description: text('description').notNull(),
  occurred_at: date('occurred_at').notNull(),
  created_at: instant('created_at').defaultNow().notNull(),
}, table => [check('clinic_positive_amount', sql`${table.amount_paise} > 0`)]);

export const content = pgTable('clinic_content', {
  slug: text('slug').notNull(),
  language: language('language').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  published: boolean('published').default(false).notNull(),
}, table => [primaryKey({ columns: [table.slug, table.language] })]);

export const settings = pgTable('clinic_settings', {
  id: integer('id').primaryKey(),
  value: jsonb('value').notNull(),
});

export const audit = pgTable('clinic_audit', {
  id: uuid('id').defaultRandom().primaryKey(),
  actor_id: text('actor_id').notNull(),
  action: text('action').notNull(),
  entity: text('entity').notNull(),
  created_at: instant('created_at').defaultNow().notNull(),
});

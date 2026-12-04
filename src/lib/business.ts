import { toCsv } from './csv';
import { profiles } from './profiles';
export { toCsv } from './csv';

export type Language = 'en' | 'hi' | 'mr';
export type EnquiryKind = 'GENERAL' | 'CLINIC' | 'HOME_VISIT' | 'ONLINE';
export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'APPOINTMENT_REQUESTED' | 'CLOSED';
export type AppointmentStatus = 'REQUESTED' | 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'RESCHEDULED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';
export interface BusinessSettings {
  name: string; founder: string; location: string; phone: string; whatsapp: string; email: string;
  hours: string; announcement: string; languages: string[]; address: string;
  google?: string; youtube?: string; instagram?: string;
}
export const defaultSettings: BusinessSettings = {
  name: 'VIP MAGICAL PHYSIO', founder: 'Dr. Vipul Ahire (Physio)', location: 'Shirur, Pune District, Maharashtra',
  phone: '+91 8624860808', whatsapp: profiles.whatsapp, email: '', hours: 'By appointment', announcement: '',
  languages: ['English', 'हिन्दी', 'मराठी'], address: '',
  google: profiles.google, youtube: profiles.youtube, instagram: profiles.instagram,
};
export interface EnquiryInput {
  name: string; phone: string; email?: string; kind: EnquiryKind; service: string;
  preferred_date?: string; locality?: string; message?: string; consent: boolean; language: Language;
  idempotency_key: string; website?: string; source?: string; captcha_token?: string;
}
export interface Enquiry extends Omit<EnquiryInput, 'consent' | 'idempotency_key'> {
  id: string; created_at: string; status: EnquiryStatus; next_action: string; follow_up_at: string | null;
}
export interface Appointment {
  id: string; enquiry_id: string; starts_at: string; ends_at: string; kind: EnquiryKind;
  status: AppointmentStatus; created_at: string; notes: string;
}
export interface ContentPage { slug: string; language: Language; title: string; body: string; published: boolean; }
export interface FinanceRecord { id: string; kind: 'PAYMENT' | 'EXPENSE'; amount_paise: number; description: string; occurred_at: string; created_at: string; }
export interface AuditRecord { id: string; action: string; entity: string; created_at: string; }
export const services = [
  { slug: 'orthopaedic-physiotherapy', name: 'Orthopaedic physiotherapy', description: 'Individual assessment and movement-focused support for joint, muscle and back concerns.' },
  { slug: 'neurological-rehabilitation', name: 'Neurological rehabilitation', description: 'Goal-led rehabilitation for movement, balance and everyday independence.' },
  { slug: 'post-operative-rehabilitation', name: 'Post-operative rehabilitation', description: 'A gradual return to everyday movement, in coordination with your surgical advice.' },
  { slug: 'geriatric-physiotherapy', name: 'Geriatric physiotherapy', description: 'Support for strength, balance and confident movement as you age.' },
  { slug: 'home-visit-physiotherapy', name: 'Home visit physiotherapy', description: 'Request physiotherapy in the comfort of your home in Shirur. Availability is confirmed personally.' },
  { slug: 'online-consultation', name: 'Online consultation', description: 'Discuss your goals and receive professional guidance remotely, where clinically appropriate.' },
];

async function request<Result>(path: string, method = 'GET', body?: unknown): Promise<Result> {
  const response = await fetch(`/api/${path}`, {
    method, credentials: 'same-origin', cache: 'no-store',
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new ClinicApiError(response.status, data?.error || 'The clinic workspace is temporarily unavailable. Try again shortly.');
  return data as Result;
}

export class ClinicApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function isOwner() { return (await request<{ owner: boolean }>('owner/session')).owner; }
export async function getSettings() { return { ...defaultSettings, ...await request<Partial<BusinessSettings>>('clinic/settings').catch(() => ({})) }; }
export async function getOwnerSettings() { return { ...defaultSettings, ...await request<Partial<BusinessSettings>>('owner/settings') }; }
export const saveSettings = (value: BusinessSettings) => request('owner/settings', 'PUT', value);
export const listEnquiries = () => request<Enquiry[]>('owner/enquiries');
export const addEnquiry = (input: Pick<Enquiry, 'name' | 'phone' | 'kind' | 'language'> & { source: 'PHONE' | 'WHATSAPP' }) => request('owner/enquiries', 'POST', input);
export const updateEnquiry = (id: string, patch: Partial<Pick<Enquiry, 'status' | 'next_action' | 'follow_up_at'>>) => request(`owner/enquiries/${id}`, 'PATCH', patch);
export const listAppointments = () => request<Appointment[]>('owner/appointments');
export const saveAppointment = (input: Omit<Appointment, 'id' | 'created_at'>, id?: string) => request(id ? `owner/appointments/${id}` : 'owner/appointments', id ? 'PUT' : 'POST', input);
export const listContent = (language?: Language) => request<ContentPage[]>(language ? `clinic/content?language=${language}` : 'owner/content');
export const saveContent = (value: ContentPage) => request('owner/content', 'PUT', value);
export const listFinance = () => request<FinanceRecord[]>('owner/finance');
export const addFinance = (value: Omit<FinanceRecord, 'id' | 'created_at'>) => request('owner/finance', 'POST', value);
export const listAudit = () => request<AuditRecord[]>('owner/audit');

export const isConfigured = false;
export async function submitEnquiry(_input: EnquiryInput): Promise<string> {
  throw new Error('Please request an appointment by phone or WhatsApp.');
}

export function downloadCsv(rows: object[], filename: string) {
  const url = URL.createObjectURL(new Blob([toCsv(rows as Record<string, unknown>[])], {type:'text/csv;charset=utf-8;'}));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}

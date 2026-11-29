import { acceptInvite, login, logout, requestPasswordRecovery, updateUser } from '@netlify/identity';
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
export interface Enquiry extends EnquiryInput {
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

async function api<Result>(path: string, payload?: object): Promise<Result> {
  const response = await fetch(`/api/${path}`, {
    credentials: 'same-origin',
    ...(payload && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new Error(data?.error || 'The service is temporarily unavailable. Please try again.');
  return data;
}
export async function getSettings(): Promise<BusinessSettings> {
  return { ...defaultSettings, ...await api<Partial<BusinessSettings>>('settings') };
}
export async function saveSettings(value: BusinessSettings) {
  await api('owner/settings', value);
}
export const getRequestStatus = () => api<{ enabled: boolean }>('request-status');
export async function submitEnquiry(input: EnquiryInput): Promise<string> {
  const { reference } = await api<{ reference: string }>('enquiries', input);
  if (!reference) throw new Error('Your request could not be verified. Please try again using the same form.');
  return reference;
}
export { login as signIn, logout as signOut, requestPasswordRecovery as requestPasswordReset };
export async function isOwner(): Promise<boolean> {
  return (await api<{ owner: boolean }>('owner/session')).owner === true;
}
export async function changePassword(password: string) {
  if (password.length < 12) throw new Error('Use at least 12 characters.');
  await updateUser({ password });
}
export async function completeInvite(token: string, password: string) {
  if (password.length < 12) throw new Error('Use at least 12 characters.');
  const user = await acceptInvite(token, password);
  if (user.email) await login(user.email, password);
}
export const listEnquiries = () => api<Enquiry[]>('owner/enquiries');
export const updateEnquiry = (id: string, patch: Partial<Pick<Enquiry, 'status' | 'next_action' | 'follow_up_at'>>) => api('owner/enquiries', { id, ...patch });
export const listAppointments = () => api<Appointment[]>('owner/appointments');
export const saveAppointment = (input: Omit<Appointment, 'id' | 'created_at'>, id?: string) => api('owner/appointments', { ...input, id });
export const listContent = (language?: Language) => api<ContentPage[]>(language ? `content?language=${encodeURIComponent(language)}` : 'owner/content');
export const saveContent = (page: ContentPage) => api('owner/content', page);
export const listFinance = () => api<FinanceRecord[]>('owner/finance');
export const addFinance = (input: Omit<FinanceRecord, 'id' | 'created_at'>) => api('owner/finance', input);
export const listAudit = () => api<AuditRecord[]>('owner/audit');
export function downloadCsv(rows: object[], filename: string) {
  const url = URL.createObjectURL(new Blob([toCsv(rows as Record<string, unknown>[])], {type:'text/csv;charset=utf-8;'}));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}

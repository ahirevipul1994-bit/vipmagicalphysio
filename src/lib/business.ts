import { login, logout, requestPasswordRecovery, updateUser } from '@netlify/identity';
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
  languages: ['English', 'हिन्दी', 'मराठी'], address: 'New Nagarparishad Road, Near Omkar MRI Centre, Shirur, Pune District, Maharashtra – 412210',
  google: profiles.google, youtube: profiles.youtube, instagram: profiles.instagram,
};
export interface EnquiryInput {
  name: string; phone: string; email?: string; kind: EnquiryKind; service: string;
  preferred_date?: string; locality?: string; message?: string; consent: boolean; language: Language;
  idempotency_key: string; website?: string; source?: string;
}
export interface Enquiry extends Omit<EnquiryInput, 'idempotency_key' | 'website'> {
  id: string; reference: string; created_at: string; status: EnquiryStatus; next_action: string; follow_up_at: string | null;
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

async function api<T>(url: string, body?: object): Promise<T> {
  const response = await fetch(url, body === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new Error(data?.error || 'This service is temporarily unavailable. Please try again.');
  return data;
}
function workspace<T>(resource: string, body?: object, filters: Record<string, string> = {}) {
  return api<T>(`/api/clinic/workspace?${new URLSearchParams({ resource, ...filters })}`, body);
}
export async function getSettings(): Promise<BusinessSettings> {
  return { ...defaultSettings, ...await workspace<Partial<BusinessSettings>>('settings') };
}
export async function saveSettings(value: BusinessSettings) {
  await workspace('settings', value);
}
export async function submitEnquiry(input: EnquiryInput): Promise<string> {
  const { reference } = await api<{ reference: string }>('/api/clinic/enquiries', input);
  if (!reference) throw new Error('Your request could not be verified. Please try again using the same form.');
  return reference;
}
export const signIn = login;
export const signOut = logout;
export async function isOwner(): Promise<boolean> {
  const response = await fetch('/api/clinic/workspace?resource=session');
  return response.ok && (await response.json().catch(() => null))?.authorized === true;
}
export const requestPasswordReset = requestPasswordRecovery;
export async function changePassword(password: string) {
  if (password.length < 12) throw new Error('Use at least 12 characters.');
  await updateUser({ password });
}
export async function listEnquiries(): Promise<Enquiry[]> {
  return workspace('enquiries');
}
export async function updateEnquiry(id: string, patch: Partial<Pick<Enquiry, 'status' | 'next_action' | 'follow_up_at'>>) {
  await workspace('enquiries', patch, { id });
}
export async function listAppointments(): Promise<Appointment[]> {
  return workspace('appointments');
}
export async function saveAppointment(input: Omit<Appointment, 'id' | 'created_at'>, id?: string) {
  await workspace('appointments', input, id ? { id } : {});
}
export async function listContent(language?: Language): Promise<ContentPage[]> {
  return workspace('content', undefined, language ? { language } : {});
}
export async function saveContent(page: ContentPage) {
  await workspace('content', page);
}
export async function listFinance(): Promise<FinanceRecord[]> {
  return workspace('finance');
}
export async function addFinance(input: Omit<FinanceRecord, 'id' | 'created_at'>) {
  await workspace('finance', input);
}
export async function listAudit(): Promise<AuditRecord[]> {
  return workspace('audit');
}
export function downloadCsv(rows: object[], filename: string) {
  const url = URL.createObjectURL(new Blob([toCsv(rows as Record<string, unknown>[])], {type:'text/csv;charset=utf-8;'}));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}

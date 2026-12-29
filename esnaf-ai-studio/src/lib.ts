import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SiteSpec } from '../engine/spec.ts';
import type { PackageKey, Stage } from '../shared/domain.ts';
export type Config = { url: string; key: string; kurulu: boolean; veritabani: boolean; kurulumKodu: boolean; adres: string };
export type Business = { id: string; source: string; is_sample: boolean; google_place_id: string | null; google_fetched_at: string | null; name: string; sector: string; phone: string | null; address: string | null; city: string; lat: number | null; lng: number | null; maps_url: string | null; website: string | null; instagram: string | null; rating: number | null; rating_count: number | null; photos: { name: string; author: string; uri: string }[]; website_status: string; website_check: { summary: string; findings: string[]; good: string[]; url: string } | null; website_checked_at: string | null; potential_score: number; priority: number; notes: string; services: string; whatsapp_consent: boolean; whatsapp_consent_note: string; opted_out_at: string | null; hidden: boolean; discovered_at: string };
export type Opportunity = { id: string; business_id: string; stage: Stage; stage_changed_at: string; package_key: PackageKey | null; offer_price: number | null; offered_at: string | null; follow_up_at: string | null; lost_reason: string };
export type Demo = { id: string; business_id: string; package_key: PackageKey; package_price: number; slug: string; panel_code: string; status: string; generator: string; version: number; error: string | null; expires_at: string | null; view_count: number; last_viewed_at: string | null; customer_approved_at: string | null; customer_approval_note: string | null; custom_domain: string | null; published_at: string | null; created_at: string; updated_at: string };
export type DemoFull = Demo & { spec: SiteSpec | null; previous_spec: SiteSpec | null };
export type Message = { id: string; business_id: string; demo_id: string | null; direction: 'giden' | 'gelen'; channel: string; body: string; status: string; error: string | null; sent_at: string | null; created_at: string };
export type Sale = { id: string; business_id: string; demo_id: string | null; package_key: PackageKey; agreed_price: number; paid_amount: number; payment_status: string; sold_at: string; paid_at: string | null; delivered_at: string | null; note: string };
export type Package = { id: string; key: PackageKey; name: string; tagline: string; price: number; max_pages: number; features: string[]; sort: number };
export type Settings = { owner_id: string; agency_name: string; contact_name: string; contact_phone: string; target_city: string; target_province: string; target_lat: number; target_lng: number; target_radius_m: number; iban: string; iban_holder: string; bank_name: string; demo_expiry_days: number; google_refresh_days: number; daily_message_limit: number; ai_model: string; message_template: string };
export type Integration = { provider: string; secret_hint: string; config: Record<string, string>; status: string; last_error: string | null; checked_at: string | null };
export type Research = { id: string; business_id: string; status: string; error: string | null; created_at: string; sources: { url: string; title: string }[]; report: null | { ozet: string; sunulan_hizmetler: string[]; guclu_yonler: string[]; zayif_yonler: string[]; dijital_firsatlar: string[]; hedef_kitle: string; site_degerlendirmesi: string; sosyal_medya: string; rakipler: { ad: string; site: string | null; not: string }[]; gerekli_sayfalar: string[]; satis_yaklasimi: string[]; onerilen_paket: PackageKey; paket_gerekcesi: string; tasarim_onerisi: string; eksik_bilgiler: string[] } };
export type Template = { id: string; key: string; sector: string; name: string; description: string; is_active: boolean; design: Record<string, unknown> };

export let sb: SupabaseClient; export let config: Config;
export async function boot() { const r = await fetch('/api/config'); if (!r.ok) throw new Error('Sunucu ayarları okunamadı.'); config = await r.json(); sb = createClient(config.url, config.key); }
export class ApiError extends Error { constructor(m: string, public kod: string) { super(m); } }
export async function api<T = { tamam: true }>(path: string, body?: unknown, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  const { data } = await sb.auth.getSession(); let r: Response;
  try { r = await fetch('/api' + path, { method, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), Authorization: `Bearer ${data.session?.access_token ?? ''}` }, body: body === undefined ? undefined : JSON.stringify(body) }); } catch { throw new ApiError('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.', 'baglanti'); }
  const j = await r.json().catch(() => null); if (!r.ok) { if (r.status === 401) void sb.auth.signOut(); throw new ApiError(j?.hata ?? 'İşlem tamamlanamadı.', j?.kod ?? 'hata'); } return j as T;
}
/** Supabase yanıtını açar; hatayı kullanıcıya gösterilebilir Türkçe metne çevirir. */
export async function q<T>(p: PromiseLike<{ data: T; error: { message: string; code?: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await p; if (!error) return data as NonNullable<T>; console.error(error);
  throw new Error(error.code === 'P0001' ? error.message : error.code === '23514' ? 'Girilen değer izin verilen aralığın dışında.' : error.code === '23505' ? 'Bu kayıt zaten var.' : 'Kayıt yapılamadı. Bağlantınızı kontrol edip tekrar deneyin.');
}
/** Supabase tek istekte en çok 1000 satır verir; tüm sayfaları sırayla okur. */
export async function all<T>(table: string, cols = '*', order = 'created_at'): Promise<T[]> {
  const out: T[] = []; for (let i = 0; ; i += 1000) { const l = await q(sb.from(table).select(cols).order(order, { ascending: false }).order('id').range(i, i + 999)); out.push(...(l as T[])); if (l.length < 1000) return out; }
}
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
export const dt = (s?: string | null, time = false) => (s ? new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', year: 'numeric', ...(time && s.length > 10 ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(new Date(s.length === 10 ? s + 'T12:00:00Z' : s)) : '—');
export async function copy(t: string) { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } }

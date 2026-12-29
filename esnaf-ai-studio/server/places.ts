// Google Places API (New). Yalnızca resmî uç noktalar; sonuçlar kullanıcı seçmeden kaydedilmez.
import { scoreBusiness, SECTORS, type Sector } from '../shared/domain.ts';
import { Problem } from './env.ts';
const API = 'https://places.googleapis.com/v1/';
const FIELDS = ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount', 'websiteUri', 'nationalPhoneNumber', 'internationalPhoneNumber', 'googleMapsUri', 'photos', 'primaryType', 'types', 'regularOpeningHours.periods', 'businessStatus'];
type Period = { open?: { day: number; hour: number; minute: number }; close?: { day: number; hour: number; minute: number } };
type Place = { id: string; displayName?: { text: string }; formattedAddress?: string; location?: { latitude: number; longitude: number }; rating?: number; userRatingCount?: number; websiteUri?: string; nationalPhoneNumber?: string; internationalPhoneNumber?: string; googleMapsUri?: string; photos?: { name: string; authorAttributions?: { displayName: string; uri?: string }[] }[]; primaryType?: string; types?: string[]; regularOpeningHours?: { periods?: Period[] }; businessStatus?: string };

export async function google<T>(key: string, path: string, mask: string, body?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': mask, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) }); }
  catch { throw new Problem('Google Places servisine ulaşılamadı. İnternet bağlantısını kontrol edip tekrar deneyin.', 502, 'google_ulasilamadi'); }
  if (r.ok) return r.json() as Promise<T>;
  const m = ((await r.json().catch(() => null)) as { error?: { message?: string; status?: string } } | null)?.error;
  console.error('google', r.status, m?.message);
  if (/API key not valid/i.test(m?.message ?? '')) throw new Problem('Google API anahtarı geçersiz. API Ayarları sayfasından kontrol edin.', 424, 'google_anahtar');
  if (r.status === 403) throw new Problem('Google bu isteği reddetti. Google Cloud projenizde "Places API (New)" açık mı, faturalandırma etkin mi ve anahtar kısıtlamaları bu sunucuya izin veriyor mu kontrol edin.', 424, 'google_yetki');
  if (r.status === 429) throw new Problem('Google Places kotanız doldu. Bir süre sonra tekrar deneyin.', 429, 'google_kota');
  if (r.status === 404) throw new Problem('Bu işletme Google üzerinde artık bulunamıyor.', 404, 'google_yok');
  throw new Problem(`Google Places hata döndürdü (${r.status}).`, 502, 'google_hata');
}
const SOCIAL = /(^|\.)(instagram|facebook|fb|linktr|twitter|x|tiktok|wa|whatsapp|youtube|business\.site|linkin)\.?(com|ee|me|site|bio)?$/i;
export const isSocial = (url?: string | null) => { try { return SOCIAL.test(new URL(url!).hostname.replace(/^(www|m|tr-tr|api)\./, '')); } catch { return false; } };
const hm = (x: { hour: number; minute: number }) => `${String(x.hour).padStart(2, '0')}:${String(x.minute).padStart(2, '0')}`;

export function toBusiness(p: Place, sector: Sector, city: string) {
  const website = p.websiteUri ?? null, social = isSocial(website), phone = p.nationalPhoneNumber ?? p.internationalPhoneNumber ?? null;
  const row = {
    source: 'google' as const, google_place_id: p.id, google_fetched_at: new Date().toISOString(), name: p.displayName?.text ?? 'Adsız işletme', sector, phone, address: p.formattedAddress ?? null, city,
    lat: p.location?.latitude ?? null, lng: p.location?.longitude ?? null, maps_url: p.googleMapsUri ?? null, website, instagram: website && /instagram\.com/i.test(website) ? website : null,
    rating: p.rating ?? null, rating_count: p.userRatingCount ?? null,
    photos: (p.photos ?? []).slice(0, 6).map((x) => ({ name: x.name, author: x.authorAttributions?.[0]?.displayName ?? '', uri: x.authorAttributions?.[0]?.uri ?? '' })),
    hours: (p.regularOpeningHours?.periods ?? []).filter((x) => x.open).map((x) => ({ day: x.open!.day, open: hm(x.open!), close: x.close ? hm(x.close) : '23:59' })),
    website_status: !website ? 'yok' : social ? 'sosyal' : 'bilinmiyor',
  };
  return { ...row, ...scoreBusiness(row) };
}
const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371; };

export async function search(key: string, q: { sector: Sector; text: string; city: string; lat: number; lng: number; radius: number; page?: string }) {
  const s = SECTORS[q.sector], dLat = q.radius / 111320, dLng = dLat / Math.cos((q.lat * Math.PI) / 180);
  const body = {
    textQuery: `${q.text || s.query} ${q.city}`.trim(), languageCode: 'tr', regionCode: 'TR', pageSize: 20, ...(q.page ? { pageToken: q.page } : {}),
    ...(!q.text && s.google[0] ? { includedType: s.google[0] } : {}),
    locationRestriction: { rectangle: { low: { latitude: q.lat - dLat, longitude: q.lng - dLng }, high: { latitude: q.lat + dLat, longitude: q.lng + dLng } } },
  };
  const r = await google<{ places?: Place[]; nextPageToken?: string }>(key, 'places:searchText', [...FIELDS.map((f) => 'places.' + f), 'nextPageToken'].join(','), body);
  const rows = (r.places ?? []).filter((p) => p.businessStatus !== 'CLOSED_PERMANENTLY' && (!p.location || km(q, { lat: p.location.latitude, lng: p.location.longitude }) * 1000 <= q.radius)).map((p) => toBusiness(p, q.sector, q.city));
  return { rows, next: r.nextPageToken ?? null };
}
export const details = async (key: string, id: string, sector: Sector, city: string) => toBusiness(await google<Place>(key, `places/${encodeURIComponent(id)}?languageCode=tr&regionCode=TR`, FIELDS.join(',')), sector, city);
export async function photo(key: string, name: string, w: number) {
  if (!/^places\/[\w-]+\/photos\/[\w-]+$/.test(name)) throw new Problem('Geçersiz görsel.', 422);
  const r = await google<{ photoUri: string }>(key, `${name}/media?maxWidthPx=${Math.min(1200, Math.max(100, w || 600))}&skipHttpRedirect=true`, '*');
  const img = await fetch(r.photoUri, { signal: AbortSignal.timeout(15000) }); if (!img.ok) throw new Problem('Görsel alınamadı.', 502);
  return img;
}

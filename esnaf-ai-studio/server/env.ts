import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
const need = (k: string) => { const v = process.env[k]; if (!v) { console.error(`Eksik ortam değişkeni: ${k}. .env.example dosyasına bakın.`); process.exit(1); } return v; };
export const env = { url: need('SUPABASE_URL'), publishable: need('SUPABASE_PUBLISHABLE_KEY'), secret: need('SUPABASE_SECRET_KEY'), setupCode: process.env.SETUP_CODE ?? '', key: need('APP_ENCRYPTION_KEY'), publicUrl: (process.env.PUBLIC_URL ?? 'http://127.0.0.1:8787').replace(/\/$/, ''), port: Number(process.env.PORT ?? 8787) };
/** Yalnızca sunucuda kullanılan, RLS'yi aşan istemci. Her sorgu demo kimliğiyle sınırlandırılır. */
export const db = createClient(env.url, env.secret, { auth: { persistSession: false, autoRefreshToken: false } });
export const sign = (purpose: string, value: string) => createHmac('sha256', env.key).update(`${purpose}:${value}`).digest('base64url');
export const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
/** Sahibin taslak ön izlemesi için süreli imza. */
export const previewToken = (demoId: string, ttlMs = 36e5) => { const exp = Date.now() + ttlMs; return `${exp}.${sign('onizleme', `${demoId}.${exp}`)}`; };
export const checkPreview = (demoId: string, t: string) => { const [exp, sig = ''] = t.split('.'); return Number(exp) > Date.now() && same(sig, sign('onizleme', `${demoId}.${exp}`)); };
const hits = new Map<string, number[]>();
export function limited(key: string, max: number, windowMs: number) {
  const now = Date.now(), l = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (l.length >= max) return true;
  l.push(now); hits.set(key, l); if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > 36e5) hits.delete(k);
  return false;
}

/** Entegrasyon anahtarları AES-256-GCM ile şifrelenir; bağlam (sağlayıcı) kimlik doğrulamasına dahildir. */
const aes = createHash('sha256').update('entegrasyon:' + env.key).digest();
export function seal(text: string, aad: string) { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', aes, iv).setAAD(Buffer.from(aad)); const b = Buffer.concat([c.update(text, 'utf8'), c.final()]); return [iv, c.getAuthTag(), b].map((x) => x.toString('base64url')).join('.'); }
export function open(sealed: string, aad: string) { const [iv, tag, b] = sealed.split('.').map((x) => Buffer.from(x, 'base64url')); const d = createDecipheriv('aes-256-gcm', aes, iv).setAAD(Buffer.from(aad)); d.setAuthTag(tag); return Buffer.concat([d.update(b), d.final()]).toString('utf8'); }
/** Kullanıcıya gösterilebilen, anlaşılır hata. */
export class Problem extends Error { constructor(message: string, public status = 400, public kod = 'hata') { super(message); } }

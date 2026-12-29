import { db, open, Problem, seal } from './env.ts';
export const PROVIDERS = ['anthropic', 'google_places', 'pexels', 'whatsapp'] as const;
export type Provider = (typeof PROVIDERS)[number];
export const PROVIDER_LABEL: Record<Provider, string> = { anthropic: 'Yapay zekâ (Anthropic)', google_places: 'Google Places', pexels: 'Pexels', whatsapp: 'WhatsApp Business Platform' };
export type WaSecret = { token: string; app_secret: string; verify_token: string };
type Row = { secret_enc: string | null; config: Record<string, string> };

export async function load(owner: string, p: Provider) {
  const { data, error } = await db.from('integrations').select('secret_enc,config').eq('owner_id', owner).eq('provider', p).maybeSingle();
  if (error) throw new Error(error.message);
  const r = data as Row | null; if (!r?.secret_enc) return null;
  try { return { secret: open(r.secret_enc, p), config: r.config ?? {} }; } catch { throw new Problem(`${PROVIDER_LABEL[p]} anahtarı çözülemedi. API Ayarları sayfasından yeniden girin.`, 409, 'anahtar_bozuk'); }
}
export async function need(owner: string, p: Provider) {
  const r = await load(owner, p);
  if (!r) throw new Problem(`${PROVIDER_LABEL[p]} bağlantısı kurulmamış. API Ayarları sayfasından anahtarınızı ekleyin.`, 412, 'anahtar_yok');
  return r;
}
export async function save(owner: string, p: Provider, secret: string | null, config: Record<string, string>, hint: string) {
  const row = { owner_id: owner, provider: p, config, status: 'kayitli', last_error: null, checked_at: null, ...(secret ? { secret_enc: seal(secret, p), secret_hint: hint } : {}) };
  const { error } = await db.from('integrations').upsert(row, { onConflict: 'owner_id,provider' }); if (error) throw new Error(error.message);
}
export async function mark(owner: string, p: Provider, err: string | null) {
  await db.from('integrations').update({ status: err ? 'hata' : 'calisiyor', last_error: err, checked_at: new Date().toISOString() }).eq('owner_id', owner).eq('provider', p);
}

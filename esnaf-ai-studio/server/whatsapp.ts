// WhatsApp Business Platform (Cloud API). Gönderim yalnızca kullanıcının tek tek onayıyla tetiklenir.
import { createHmac } from 'node:crypto';
import { Hono } from 'hono';
import { normalizePhone } from '../shared/domain.ts';
import { db, Problem, same } from './env.ts';
import { load, need, type WaSecret } from './integrations.ts';
const GRAPH = 'https://graph.facebook.com/v23.0/';
export async function graph<T>(token: string, path: string, body?: unknown): Promise<T> {
  let r: Response; try { r = await fetch(GRAPH + path, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) }); } catch { throw new Problem('WhatsApp servisine ulaşılamadı.', 502, 'wa_ulasilamadi'); }
  const j = (await r.json().catch(() => ({}))) as T & { error?: { code: number; message: string } }; if (r.ok) return j;
  const c = j.error?.code; console.error('whatsapp', r.status, c, j.error?.message);
  throw new Problem(c === 190 ? 'WhatsApp erişim anahtarı geçersiz veya süresi dolmuş.' : c === 131047 ? '24 saatlik yanıt süresi dolmuş; onaylı bir şablon gerekiyor.' : c === 131026 ? 'Bu numara WhatsApp mesajı alamıyor.' : c === 132001 ? 'Şablon bulunamadı veya onaylı değil.' : `WhatsApp isteği kabul etmedi${c ? ` (kod ${c})` : ''}.`, 424, 'wa_hata');
}
export const secretOf = (s: string) => JSON.parse(s) as WaSecret;
export async function sendMessage(owner: string, id: string) {
  const { data: m } = await db.from('whatsapp_messages').select('id,business_id,demo_id,body,status,direction,businesses(name,phone,whatsapp_consent,opted_out_at,is_sample),website_demos(slug,access_token)').eq('id', id).eq('owner_id', owner).maybeSingle();
  if (!m || m.direction !== 'giden') throw new Problem('Mesaj bulunamadı.', 404);
  if (m.status !== 'taslak') throw new Problem('Bu mesaj zaten gönderilmiş.', 409);
  const b = m.businesses as unknown as { name: string; phone: string | null; whatsapp_consent: boolean }, to = normalizePhone(b.phone); if (!to) throw new Problem('İşletmenin geçerli bir telefon numarası yok.', 422);
  const { secret, config } = await need(owner, 'whatsapp'), { token } = secretOf(secret);
  const { data: last } = await db.from('whatsapp_messages').select('created_at').eq('business_id', m.business_id).eq('direction', 'gelen').order('created_at', { ascending: false }).limit(1).maybeSingle();
  const open = last && Date.now() - Date.parse(last.created_at) < 864e5;
  if (!open && !config.template_name) throw new Problem('İşletme son 24 saatte size yazmadığı için onaylı bir WhatsApp şablonu gerekiyor. API Ayarları sayfasına şablon adını ekleyin veya mesajı kendi WhatsApp uygulamanızdan gönderin.', 422, 'wa_sablon');
  // Önce satır "gönderildi" yapılır: RET, izin ve günlük sınır kuralları veritabanında denetlenir, çift tıklama ikinci mesajı doğurmaz.
  const { data: claim, error } = await db.from('whatsapp_messages').update({ status: 'gonderildi', channel: 'cloud_api' }).eq('id', id).eq('status', 'taslak').select('id');
  if (error) throw new Problem(error.message, 422, 'wa_kural'); if (!claim?.length) throw new Problem('Bu mesaj zaten gönderiliyor.', 409);
  try {
    const r = await graph<{ messages: { id: string }[] }>(token, `${config.phone_number_id}/messages`, open ? { messaging_product: 'whatsapp', to, type: 'text', text: { body: m.body, preview_url: true } }
      : { messaging_product: 'whatsapp', to, type: 'template', template: { name: config.template_name, language: { code: config.template_lang || 'tr' }, components: [{ type: 'body', parameters: [{ type: 'text', text: b.name }, { type: 'text', text: m.body.match(/https?:\/\/\S+/)?.[0] ?? '-' }] }] } });
    await db.from('whatsapp_messages').update({ provider_id: r.messages[0].id, ...(open ? {} : { body: `[Onaylı şablon: ${config.template_name}]\n${m.body}` }) }).eq('id', id); return { ok: true };
  } catch (e) { await db.from('whatsapp_messages').update({ status: 'basarisiz', error: (e as Error).message }).eq('id', id); throw e; }
}
export const webhook = new Hono();
const owner = async () => (await db.from('profiles').select('id').limit(1).maybeSingle()).data?.id as string | undefined;
webhook.get('/', async (c) => {
  const o = await owner(), i = o && (await load(o, 'whatsapp')); if (!i || c.req.query('hub.mode') !== 'subscribe' || !same(c.req.query('hub.verify_token') ?? '', secretOf(i.secret).verify_token)) return c.text('reddedildi', 403);
  return c.text(c.req.query('hub.challenge') ?? '');
});
type Hook = { entry?: { changes?: { value?: { metadata?: { phone_number_id: string }; messages?: { id: string; from: string; type: string; text?: { body: string }; button?: { text: string } }[]; statuses?: { id: string; status: string; errors?: { title: string }[] }[] } }[] }[] };
webhook.post('/', async (c) => {
  const o = await owner(), i = o && (await load(o, 'whatsapp')); if (!i) return c.text('yok', 404);
  const raw = await c.req.text(), sig = 'sha256=' + createHmac('sha256', secretOf(i.secret).app_secret).update(raw).digest('hex'); if (!same(c.req.header('x-hub-signature-256') ?? '', sig)) return c.text('reddedildi', 403);
  for (const v of (JSON.parse(raw) as Hook).entry?.flatMap((e) => e.changes ?? []).map((x) => x.value) ?? []) {
    if (!v || v.metadata?.phone_number_id !== i.config.phone_number_id) continue;
    for (const s of v.statuses ?? []) {
      const st = ({ delivered: 'iletildi', read: 'okundu', failed: 'basarisiz' } as Record<string, string>)[s.status], from = st === 'iletildi' ? ['gonderildi'] : st === 'okundu' ? ['gonderildi', 'iletildi'] : ['gonderildi', 'iletildi'];
      if (st) await db.from('whatsapp_messages').update({ status: st, error: s.errors?.[0]?.title ?? null }).eq('provider_id', s.id).in('status', from);
    }
    if (v.messages?.length) {
      const { data: all, error } = await db.from('businesses').select('id,phone').eq('owner_id', o!).not('phone', 'is', null).limit(5000); if (error) throw new Error(error.message);
      for (const m of v.messages) { const b = all.find((x) => normalizePhone(x.phone) === m.from); if (!b) continue; const { error: e } = await db.from('whatsapp_messages').insert({ owner_id: o, business_id: b.id, direction: 'gelen', channel: 'cloud_api', status: 'alindi', provider_id: m.id, body: (m.text?.body ?? m.button?.text ?? `[${m.type} mesajı]`).slice(0, 4000) }); if (e && e.code !== '23505') throw new Error(e.message); }
    }
  }
  return c.text('tamam');
});

import { beforeAll, describe, expect, it } from 'vitest';
import type * as Env from '../../server/env.ts';
Object.assign(process.env, { SUPABASE_URL: 'http://127.0.0.1:1', SUPABASE_PUBLISHABLE_KEY: 'x', SUPABASE_SECRET_KEY: 'x', APP_ENCRYPTION_KEY: 'a'.repeat(64), SETUP_CODE: 'x' });
let env: typeof Env; beforeAll(async () => { env = await import('../../server/env.ts'); });
describe('anahtar şifreleme', () => {
  it('geri açılır, düz metin içermez, her seferinde farklıdır', () => { const a = env.seal('gizli', 'anthropic'); expect(a).not.toContain('gizli'); expect(a).not.toBe(env.seal('gizli', 'anthropic')); expect(env.open(a, 'anthropic')).toBe('gizli'); });
  it('başka sağlayıcı için veya değiştirilmiş halde açılmaz', () => { const a = env.seal('gizli', 'anthropic'); expect(() => env.open(a, 'whatsapp')).toThrow(); expect(() => env.open(a.slice(0, -3) + 'AAA', 'anthropic')).toThrow(); });
  it('ön izleme imzası demoya özeldir ve süresi dolar', () => { const t = env.previewToken('d1'); expect(env.checkPreview('d1', t)).toBe(true); expect(env.checkPreview('d2', t)).toBe(false); expect(env.checkPreview('d1', env.previewToken('d1', -1))).toBe(false); });
});
describe('site kontrolü', () => {
  it('iç ağ adreslerini reddeder', async () => { const { publicIp } = await import('../../server/sitecheck.ts'); for (const ip of ['127.0.0.1', '10.0.0.1', '172.16.1.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', 'x']) expect(publicIp(ip), ip).toBe(false); expect(publicIp('8.8.8.8')).toBe(true); expect(publicIp('2606:4700::1111')).toBe(true); });
  it('eski siteyi bulgularıyla işaretler, güncel siteyi ayırır', async () => {
    const { analyse } = await import('../../server/sitecheck.ts');
    const old = analyse('<html><head><title>x</title></head><body><font>Eski</font>© 2012</body></html>', new URL('http://eski.com'), 900, 2026), good = analyse(`<!doctype html><html lang="tr"><head><title>İyi Site Çerkezköy</title><meta name="viewport" content="width=device-width"><meta name="description" content="Açıklama metni burada yeterince uzun yazıldı."></head><body><h1>Merhaba</h1><p>${'metin '.repeat(120)}</p><a href="tel:0500">Ara</a><a href="https://wa.me/90">WhatsApp</a><form></form>© 2026</body></html>`, new URL('https://iyi.com'), 300, 2026);
    expect(old.status).not.toBe(good.status); expect(old.findings.length).toBeGreaterThan(good.findings.length); expect(old.findings.length).toBeGreaterThan(1);
  });
  it('sosyal medya bağlantısını site saymaz', async () => { const { isSocial } = await import('../../server/places.ts'); expect(isSocial('https://www.instagram.com/a')).toBe(true); expect(isSocial('https://m.facebook.com/a')).toBe(true); expect(isSocial('https://ornek.com')).toBe(false); expect(isSocial(null)).toBe(false); });
});
describe('satış önerileri', () => {
  const b = (id: string, x = {}) => ({ id, name: id, sector: 'oto_galeri', website_status: 'yok', priority: 3, potential_score: 50, rating: 4.5, rating_count: 80, phone: '0532', hidden: false, opted_out_at: null, ...x }) as never, o = (business_id: string, stage: string, x = {}) => ({ business_id, stage, stage_changed_at: '2026-01-01T00:00:00Z', follow_up_at: null, ...x });
  it('sitesi olmayanı ve yüksek potansiyeli öne alır; kazanılanı önermez', async () => { const { prioritise, withoutSite } = await import('../../shared/insights.ts'), l = [b('a', { potential_score: 40 }), b('c', { potential_score: 90 }), b('w')], r = prioritise(l, [o('a', 'yeni'), o('c', 'yeni'), o('w', 'kazanildi')]) as { id: string }[]; expect(r[0]!.id).toBe('c'); expect(r.map((x) => x.id)).not.toContain('w'); expect((withoutSite(l) as { id: string }[])[0]!.id).toBe('c'); });
  it('takip günü gelenleri listeler', async () => { const { followUps } = await import('../../shared/insights.ts'), r = followUps([b('a'), b('c')], [o('a', 'fiyat', { follow_up_at: '2026-03-01' }), o('c', 'fiyat', { follow_up_at: '2026-04-01', stage_changed_at: '2026-03-01T00:00:00Z' })], '2026-03-01', Date.parse('2026-03-01')) as { b: { id: string } }[]; expect(r.map((x) => x.b.id)).toEqual(['a']); });
});
describe('fotoğraf kütüphanesi', () => {
  it('her sektörün örnek içeriği gerçek bir fotoğraf dosyasına bağlıdır', async () => {
    const { PACKS } = await import('../../engine/content.ts'), { default: P } = await import('../../engine/photos.json'), { existsSync } = await import('node:fs'), ph = P as unknown as Record<string, Record<string, { file: string }[]>>;
    for (const [s, p] of Object.entries(PACKS)) { for (const k of [...p.items.map((i) => i[7]!), ...p.gallery]) expect(ph[s]?.[k]?.length, `${s}/${k}`).toBeGreaterThan(0); for (const l of Object.values(ph[s]!)) for (const x of l) for (const f of [x.file, x.file.replace('.webp', '-800.webp')]) expect(existsSync(`public-site/foto/${f}`), f).toBe(true); }
  });
});

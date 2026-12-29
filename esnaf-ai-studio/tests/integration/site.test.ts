// Çalışan sunucu + gerçek Supabase bileşenleri ister: npm run supabase:local, node scripts/local-gateway.mjs, npm start
import { beforeAll, expect, it } from 'vitest';
import { composeSite } from '../../engine/compose.ts';
import { addDays, istanbulNow } from '../../engine/booking.ts';
import { db, env, previewToken } from '../../server/env.ts';
const B = env.publicUrl, ids: Record<string, { id: string; slug: string; access_token: string; panel_code: string }> = {}; let day = addDays(istanbulNow().date, 2); if (new Date(day).getUTCDay() === 0) day = addDays(day, 1);
const get = (u: string, cookie = '') => fetch(B + u, { redirect: 'manual', headers: { cookie } });
let n = 0; const post = (u: string, f: Record<string, string>, cookie = '', origin = B) => fetch(B + u, { method: 'POST', redirect: 'manual', headers: { cookie, origin, accept: 'application/json', 'x-forwarded-for': `10.0.0.${++n % 250}` }, body: new URLSearchParams(f) });
const cookieOf = (r: Response) => r.headers.getSetCookie().map((x) => x.split(';')[0]).join('; ');
beforeAll(async () => {
  const { data: p } = await db.from('profiles').select('id').single(), owner_id = p!.id, biz = { name: 'Test Galeri', city: 'Çerkezköy', phone: '05321112233' };
  await db.from('businesses').delete().eq('name', biz.name);
  const { data: b } = await db.from('businesses').insert({ ...biz, owner_id, sector: 'oto_galeri', is_sample: true, source: 'ornek' }).select('id').single();
  for (const k of ['baslangic', 'premium'] as const) { const { data, error } = await db.from('website_demos').insert({ owner_id, business_id: b!.id, package_key: k, slug: `test-${k}`, status: 'taslak', version: 1, spec: composeSite(biz, 'oto_galeri', k) }).select('id,slug,access_token,panel_code').single(); if (error) throw error; ids[k] = data; }
  return async () => { await db.from('businesses').delete().eq('id', b!.id); };
});
it('taslak dışarıya kapalı, sahibine açık; paylaşınca anahtarla açılır; süresi dolunca kapanır', async () => {
  const d = ids.premium, u = `/d/${d.slug}`;
  expect((await get(u)).status).toBe(403); expect((await get(`${u}?e=${d.access_token}`)).status).toBe(403); expect((await get(`${u}?o=9999999999999.sahte`)).status).toBe(403);
  const o = await get(`${u}?o=${previewToken(d.id)}`); expect(o.status).toBe(302); expect((await get(u, cookieOf(o))).status).toBe(200);
  await db.from('website_demos').update({ status: 'paylasildi' }).eq('id', d.id);
  expect((await get(u)).status).toBe(403); const v = cookieOf(await get(`${u}?e=${d.access_token}`)), r = await get(u, v); expect(r.status).toBe(200); expect(r.headers.get('x-robots-tag')).toContain('noindex'); expect(await r.text()).toContain('Test Galeri');
  await db.from('website_demos').update({ expires_at: new Date(0).toISOString() }).eq('id', d.id); expect((await get(u, v)).status).toBe(410);
  await db.from('website_demos').update({ expires_at: null }).eq('id', d.id);
  expect((await db.from('website_demos').update({ status: 'yayinda' }).eq('id', d.id)).error?.message).toContain('Müşteri onayı');
});
it('randevu: aynı saat iki kez alınamaz, eş zamanlı isteklerden biri kazanır', async () => {
  const u = `/d/${ids.premium.slug}`, ck = cookieOf(await get(`${u}?e=${ids.premium.access_token}`)), konu = 'compact-sedan-1-6', f = { ad: 'Deneme', telefon: '05320000000', konu, tarih: day, saat: '11:00' };
  const rs = await Promise.all([post(u + '/_randevu', f, ck), post(u + '/_randevu', f, ck), post(u + '/_randevu', f, ck)]); expect(rs.map((r) => r.status).sort()).toEqual([200, 409, 409]);
  const m = await (await get(`${u}/_musait?tarih=${day}`, ck)).json(); expect(m.saatler.find((s: { saat: string }) => s.saat === '11:00').bos).toBe(false);
  expect((await post(u + '/_randevu', { ...f, saat: '03:00' }, ck)).status).toBe(422); expect((await post(u + '/_randevu', f, ck, 'https://kotu.test')).status).toBe(403); expect((await post(u + '/_randevu', f)).status).toBe(403);
});
it('başlangıç paketinde randevu, teklif ve panel yok; iletişim formu çalışır', async () => {
  const d = ids.baslangic, u = `/d/${d.slug}`, ck = cookieOf(await get(`${u}?o=${previewToken(d.id)}`)), f = { ad: 'A', telefon: '05320000000', mesaj: 'Merhaba' };
  expect((await post(u + '/_randevu', f, ck)).status).toBe(404); expect((await post(u + '/_form', { ...f, tur: 'teklif' }, ck)).status).toBe(404); expect((await get(u + '/yonetim', ck)).status).toBe(404);
  expect((await post(u + '/_form', f, ck)).status).toBe(200); expect((await db.from('site_submissions').select('id').eq('demo_id', d.id)).data).toHaveLength(1);
});
it('panel: yanlış kod reddedilir, fiyat değişikliği sitede görünür, eski sürümle kayıt reddedilir', async () => {
  const d = ids.premium, u = `/d/${d.slug}`, v = cookieOf(await get(`${u}?e=${d.access_token}`));
  expect((await post(u + '/yonetim/giris', { kod: 'YANLIS' }, v)).status).toBe(401); expect((await post(u + '/yonetim/icerik', { title: 'x' }, v)).status).toBe(401);
  const ck = `${v}; ${cookieOf(await post(u + '/yonetim/giris', { kod: d.panel_code }, v))}`, f = { id: 'panelvan-2-0', v: '1', title: 'Panelvan 2.0', category: 'Ticari', price: '1.111.222', status: 'aktif' };
  expect((await post(u + '/yonetim/icerik', f, ck)).status).toBe(303); expect(await (await get(u + '/araclar', v)).text()).toContain('1.111.222 TL'); expect((await post(u + '/yonetim/icerik', f, ck)).status).toBe(409);
  const rv = await (await get(u + '/yonetim/randevular', ck)).text(); expect(rv).toContain('Compact Sedan 1.6'); const id = rv.match(/name="id" value="([0-9a-f-]{36})"/)![1];
  expect((await post(u + '/yonetim/kayit', { id, durum: 'iptal' }, ck)).status).toBe(303);
  const m = await (await get(`${u}/_musait?tarih=${day}`, v)).json(); expect(m.saatler.find((s: { saat: string }) => s.saat === '11:00').bos).toBe(true);
});

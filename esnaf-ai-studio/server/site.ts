import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { Hono, type Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { FACES } from '../engine/design.ts';
import { addDays, istanbulNow, MAX_AHEAD, roomsLeft, slotsFor, validDate, type Booked } from '../engine/booking.ts';
import { panelLogin, panelPage, type Submission } from '../engine/panel.ts';
import { render, esc, type Ctx } from '../engine/render.ts';
import { CAPS, parseSpec, type SiteSpec } from '../engine/spec.ts';
import { normalizePhone, slugify } from '../shared/domain.ts';
import { checkPreview, db, env, limited, same, sign } from './env.ts';

type Demo = { id: string; owner_id: string; slug: string; status: string; access_token: string; panel_code: string; spec: unknown; version: number; expires_at: string | null; custom_domain: string | null };
const COLS = 'id,owner_id,slug,status,access_token,panel_code,spec,version,expires_at,custom_domain';
const root = path.resolve(import.meta.dirname, '../public-site'), require = createRequire(import.meta.url);
const TYPES: Record<string, string> = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp' };
export const site = new Hono();

site.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff'); c.header('Referrer-Policy', 'strict-origin-when-cross-origin'); c.header('X-Frame-Options', 'SAMEORIGIN');
  if (c.res.headers.get('content-type')?.startsWith('text/html')) { c.header('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: " + new URL(env.url).origin + "; font-src 'self'; connect-src 'self'; frame-src https://www.google.com; form-action 'self'; base-uri 'none'; frame-ancestors 'self'"); if (!c.res.headers.get('cache-control')) c.header('Cache-Control', 'private, no-store'); }
});
site.get('/_site/font/:f', async (c) => {
  const f = c.req.param('f'), face = Object.values(FACES).find((x) => [x.file, x.italic].some((n) => n && ['latin', 'latin-ext'].some((s) => `${n.replace('%s', s)}.woff2` === f)));
  if (!face) return c.notFound();
  const dir = path.dirname(require.resolve(`${face.pkg}/package.json`));
  return c.body(await readFile(path.join(dir, 'files', f)), 200, { 'Content-Type': 'font/woff2', 'Cache-Control': 'public, max-age=31536000, immutable' });
});
site.get('/_site/*', async (c) => {
  const rel = c.req.path.slice('/_site/'.length); if (!/^(foto\/)?[a-z0-9-]+\.(css|js|webp)$/.test(rel)) return c.notFound();
  try { return c.body(await readFile(path.join(root, rel)), 200, { 'Content-Type': TYPES[path.extname(rel)], 'Cache-Control': rel.startsWith('foto/') ? 'public, max-age=604800' : 'public, max-age=300' }); } catch { return c.notFound(); }
});
site.get('/robots.txt', async (c) => { const d = await byHost(c); return c.text(d ? `User-agent: *\nDisallow: /yonetim\nSitemap: https://${d.custom_domain}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n'); });

const plain = (title: string, text: string) => `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>body{font:1.1rem/1.6 system-ui;display:grid;place-content:center;min-height:90vh;padding:2rem;max-width:34rem;margin:auto;color:#16191d}h1{line-height:1.2}</style><h1>${esc(title)}</h1><p>${esc(text)}</p></html>`;
async function byHost(c: Context): Promise<Demo | null> {
  const h = (c.req.header('host') ?? '').split(':')[0].toLowerCase().replace(/^www\./, '');
  if (!h.includes('.') || h === new URL(env.publicUrl).hostname || /^[\d.]+$/.test(h)) return null;
  const { data } = await db.from('website_demos').select(COLS).eq('custom_domain', h).eq('status', 'yayinda').maybeSingle(); return data as Demo | null;
}
type Hit = { d: Demo; spec: SiteSpec; ctx: Ctx; path: string; owner: boolean };
/** Adresi demoya çözer ve erişimi denetler. Taslağı yalnızca sahibi, paylaşılan demoyu yalnızca anahtarı olan görür. */
async function resolve(c: Context): Promise<Hit | Response> {
  const custom = await byHost(c); let d = custom, base = '', rest = c.req.path;
  if (!d) {
    const m = c.req.path.match(/^\/d\/([a-z0-9-]{1,80})(\/.*)?$/); if (!m) return c.html(plain('Sayfa bulunamadı', 'Adresi kontrol edin.'), 404);
    const { data, error } = await db.from('website_demos').select(COLS).eq('slug', m[1]).maybeSingle();
    if (error) { console.error('demo okunamadı', error.message); return c.html(plain('Şu an açılamıyor', 'Lütfen birkaç dakika sonra tekrar deneyin.'), 503); }
    d = data as Demo | null; base = `/d/${m[1]}`; rest = m[2] ?? '/';
  }
  if (!d || !d.spec) return c.html(plain('Demo bulunamadı', 'Bağlantı kaldırılmış olabilir.'), 404);
  const live = d.status === 'yayinda', ck = `d_${d.id.slice(0, 8)}`, secure = env.publicUrl.startsWith('https');
  let owner = false;
  if (!live) {
    c.header('X-Robots-Tag', 'noindex, nofollow, noarchive');
    const o = c.req.query('o'), e = c.req.query('e'), sess = getCookie(c, ck) ?? '', oSig = sign('sahip', d.id), eSig = sign('ziyaret', d.id + d.access_token);
    const put = (v: string) => setCookie(c, ck, v, { path: base, httpOnly: true, sameSite: 'Lax', secure, maxAge: 60 * 60 * 24 * 7 });
    const shared = ['paylasildi', 'onaylandi'].includes(d.status), fresh = !d.expires_at || new Date(d.expires_at) > new Date();
    if (o && checkPreview(d.id, o)) { put(oSig); return c.redirect(c.req.path); }
    if (e && same(e, d.access_token) && shared && fresh) { put(eSig); return c.redirect(c.req.path); }
    owner = same(sess, oSig);
    if (!owner && !(shared && fresh && same(sess, eSig))) return c.html(plain(shared && !fresh ? 'Bu demonun süresi doldu' : 'Bu demo korumalı', shared && !fresh ? 'Yeniden açılması için size ulaşan kişiye yazabilirsiniz.' : 'Size gönderilen bağlantının tamamıyla açmanız gerekiyor.'), shared && !fresh ? 410 : 403);
  }
  try { return { d, spec: parseSpec(d.spec, 20), path: rest, owner, ctx: { base, origin: custom ? `https://${d.custom_domain}` : env.publicUrl, mode: live ? 'yayin' : 'demo', notice: d.status === 'taslak' ? 'Taslak ön izleme: bu bağlantı müşteriye henüz açık değil.' : undefined } }; }
  catch (e) { console.error('site tanımı geçersiz', d.id, e); return c.html(plain('Demo açılamadı', 'Site tanımı geçersiz. Panelden yeniden oluşturun.'), 500); }
}
const ip = (c: Context) => c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? 'yerel';
const foreign = (c: Context) => { const o = c.req.header('origin'); return !!o && o !== 'null' && new URL(o).host !== c.req.header('host'); };
const fields = async (c: Context) => Object.fromEntries(Object.entries(await c.req.parseBody()).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : '']));
const bookings = async (id: string, from: string, to: string) => { const { data, error } = await db.from('site_submissions').select('slot_date,slot_time,item,details').eq('demo_id', id).eq('kind', 'randevu').in('status', ['yeni', 'onaylandi']).gte('slot_date', from).lte('slot_date', to); if (error) throw error; return data as Booked[]; };

site.all('*', async (c) => {
  const h = await resolve(c); if (h instanceof Response) return h;
  const { d, spec, ctx } = h, P = h.path.replace(/\/$/, '') || '/', caps = CAPS[spec.pack];
  if (P.startsWith('/yonetim')) return caps.panel ? panel(c, h, P.slice(8).replace(/^\//, '')) : c.html(render(spec, 'yok', ctx).html, 404);
  if (c.req.method === 'GET' || c.req.method === 'HEAD') {
    if (P === '/sitemap.xml' && ctx.mode === 'yayin') { const u = [...spec.pages.map((p) => p.slug), ...(caps.details ? spec.items.filter((i) => i.status !== 'gizli').map((i) => `${spec.pages[1]?.slug}/${i.id}`) : [])]; return c.body(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u.map((x) => `<url><loc>${ctx.origin}${ctx.base}/${x}</loc></url>`).join('')}</urlset>`, 200, { 'Content-Type': 'application/xml' }); }
    if (P === '/_musait') {
      if (!caps.booking) return c.json({ mesaj: 'Bu pakette online randevu yok.' }, 404);
      const t = c.req.query('tarih') ?? '', out = c.req.query('cikis') ?? '', today = istanbulNow().date;
      if (spec.booking.mode === 'stay') { const room = spec.items.find((i) => i.id === c.req.query('konu')); const bad = stayError(t, out, today); if (bad || !room) return c.json({ mesaj: bad ?? 'Oda bulunamadı.' }, 200); const n = roomsLeft(room.stock, room.id, t, out, await bookings(d.id, addDays(t, -30), out)); return c.json({ mesaj: n ? `${room.title} bu tarihlerde müsait.` : 'Bu tarihlerde bu oda dolu. Başka bir oda veya tarih deneyin.', bos: n > 0 }); }
      const seats = Math.min(30, Math.max(1, Number(c.req.query('kisi')) || 1));
      return c.json({ saatler: validDate(t) ? slotsFor(spec, t, await bookings(d.id, t, t), istanbulNow(), seats).map((s) => ({ saat: s.time, bos: s.free.length > 0 })) : [] });
    }
    const r = render(spec, P, ctx);
    if (P === '/' && r.status === 200 && !h.owner && c.req.method === 'GET') void db.rpc('count_demo_view', { p_demo: d.id }).then(({ error }) => error && console.error(error.message));
    return c.html(r.html, r.status as 200);
  }
  if (c.req.method !== 'POST' || !['/_form', '/_randevu'].includes(P)) return c.notFound();
  const json = c.req.header('accept')?.includes('application/json'), say = (mesaj: string, status = 200) => (json ? c.json({ mesaj }, status as 200) : c.html(plain(status < 400 ? 'Teşekkürler' : 'Gönderilemedi', mesaj), status as 200));
  if (foreign(c)) return say('İstek reddedildi.', 403);
  if (limited(`form:${d.id}:${ip(c)}`, 8, 6e5)) return say('Çok sık denediniz. Birkaç dakika sonra tekrar deneyin.', 429);
  const f = await fields(c); if (f.web) return say('Talebiniz alındı.');
  if (!f.ad || f.ad.length > 100 || !normalizePhone(f.telefon)) return say('Ad ve geçerli bir telefon numarası yazın.', 422);
  const row = { owner_id: d.owner_id, demo_id: d.id, name: f.ad, phone: f.telefon.slice(0, 30), message: (f.mesaj ?? '').slice(0, 1500) };
  if (P === '/_form') {
    const kind = f.tur === 'teklif' ? 'teklif' : 'iletisim'; if (kind === 'teklif' && !caps.quote) return say('Bu pakette teklif formu yok.', 404);
    if (kind === 'iletisim' && !row.message) return say('Mesajınızı yazın.', 422);
    const { error } = await db.from('site_submissions').insert({ ...row, kind, item: spec.items.some((i) => i.id === f.konu) ? f.konu : '' });
    if (error) { console.error(error.message); return say('Kaydedilemedi. Lütfen telefonla ulaşın.', 500); }
    return say('Talebiniz alındı. En kısa sürede dönüş yapılacak.');
  }
  if (!caps.booking) return say('Bu pakette online randevu yok.', 404);
  const now = istanbulNow(), b = spec.booking, item = spec.items.find((i) => i.id === f.konu && i.status === 'aktif');
  if (b.mode === 'stay') {
    const bad = stayError(f.tarih, f.cikis, now.date) ?? (item ? null : 'Oda seçin.'); if (bad) return say(bad, 422);
    if (!roomsLeft(item!.stock, item!.id, f.tarih, f.cikis, await bookings(d.id, addDays(f.tarih, -30), f.cikis))) return say('Bu tarihlerde bu oda dolu.', 409);
    const { error } = await db.from('site_submissions').insert({ ...row, kind: 'randevu', item: item!.id, slot_date: f.tarih, details: { checkout: f.cikis } });
    return error ? say('Kaydedilemedi.', 500) : say('Rezervasyon talebiniz alındı. Onay için sizi arayacağız.');
  }
  const seats = b.mode === 'table' ? Math.min(30, Math.max(1, Number(f.kisi) || 1)) : 1;
  if (b.mode === 'slot' && !item) return say(`${spec.labels.item} seçin.`, 422);
  const slot = slotsFor(spec, f.tarih ?? '', validDate(f.tarih ?? '') ? await bookings(d.id, f.tarih, f.tarih) : [], now, seats).find((s) => s.time === f.saat);
  if (!slot) return say('Geçerli bir gün ve saat seçin.', 422);
  // Aynı ana düşen istekleri veritabanındaki benzersiz dizin ayırır; kaynak doluysa sıradaki denenir.
  for (const r of slot.free) {
    const { error } = await db.from('site_submissions').insert({ ...row, kind: 'randevu', item: r, slot_date: f.tarih, slot_time: f.saat, details: b.mode === 'table' ? { kisi: seats } : { konu: item!.id } });
    if (!error) return say(`${f.tarih.split('-').reverse().join('.')} ${f.saat} için talebiniz alındı. Onay için size dönüş yapılacak.`);
    if (error.code !== '23505') { console.error(error.message); return say('Kaydedilemedi. Lütfen telefonla ulaşın.', 500); }
  }
  return say('Bu saat az önce doldu. Başka bir saat seçin.', 409);
});
function stayError(a: string, b: string, today: string) { return !validDate(a ?? '') || !validDate(b ?? '') ? 'Giriş ve çıkış tarihini seçin.' : a < today ? 'Giriş tarihi geçmişte olamaz.' : b <= a ? 'Çıkış tarihi girişten sonra olmalı.' : b > addDays(a, 30) ? 'En fazla 30 gece seçebilirsiniz.' : a > addDays(today, MAX_AHEAD * 3) ? 'Bu kadar ileri bir tarih için telefonla ulaşın.' : null; }

async function panel(c: Context, h: Hit, sub: string) {
  const { d, spec, ctx } = h, P = `${ctx.base}/yonetim`, ck = `p_${d.id.slice(0, 8)}`, tok = sign('panel', d.id + d.panel_code), caps = CAPS[spec.pack];
  const opts = { path: ctx.base || '/', httpOnly: true, sameSite: 'Lax' as const, secure: env.publicUrl.startsWith('https'), maxAge: 60 * 60 * 24 * 7 };
  if (c.req.method === 'POST' && foreign(c)) return c.html(plain('İstek reddedildi', 'Sayfayı yenileyip tekrar deneyin.'), 403);
  if (sub === 'giris' && c.req.method === 'POST') {
    if (limited(`panel:${d.id}:${ip(c)}`, 10, 9e5) || limited(`panel:${d.id}`, 60, 9e5)) return c.html(panelLogin(spec.business.name, ctx.base, 'Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin.'), 429);
    const { kod = '' } = await fields(c); if (!same(kod.toUpperCase(), d.panel_code)) return c.html(panelLogin(spec.business.name, ctx.base, 'Kod hatalı.'), 401);
    setCookie(c, ck, tok, opts); return c.redirect(P, 303);
  }
  if (!same(getCookie(c, ck) ?? '', tok)) return c.html(panelLogin(spec.business.name, ctx.base), c.req.method === 'GET' ? 200 : 401);
  if (sub === 'cikis') { deleteCookie(c, ck, { path: opts.path }); return c.redirect(P, 303); }
  const show = async (tab: string, o: { ok?: string; error?: string; edit?: string } = {}, status = 200) => { const { data, error } = await db.from('site_submissions').select('*').eq('demo_id', d.id).order('created_at', { ascending: false }).limit(300); return c.html(panelPage(spec, ctx.base, tab, (data ?? []) as Submission[], { ...o, error: o.error ?? (error ? 'Kayıtlar okunamadı.' : undefined), version: d.version }), status as 200); };
  if (c.req.method === 'GET') return show(sub, { ok: c.req.query('tamam') ? 'Kaydedildi.' : undefined, edit: c.req.query('duzenle') });
  const f = await fields(c);
  if (sub === 'kayit') {
    if (!['onaylandi', 'iptal', 'tamamlandi'].includes(f.durum) || !/^[0-9a-f-]{36}$/.test(f.id ?? '')) return show('mesajlar', { error: 'Geçersiz işlem.' }, 422);
    const { data, error } = await db.from('site_submissions').update({ status: f.durum }).eq('id', f.id).eq('demo_id', d.id).select('kind').maybeSingle();
    return error || !data ? show('mesajlar', { error: 'Güncellenemedi.' }, 500) : c.redirect(`${P}/${data.kind === 'randevu' ? 'randevular' : 'mesajlar'}?tamam=1`, 303);
  }
  const next = structuredClone(spec); let tab = 'icerik';
  if (sub === 'icerik') {
    const old = next.items.find((i) => i.id === f.id), price = f.price ? Number(f.price.replace(/\D/g, '')) : null; let id = old?.id ?? slugify(f.title ?? '');
    if (!old) while (next.items.some((i) => i.id === id)) id += '-2';
    if (!old && next.items.length >= caps.maxItems) return show(tab, { error: `Paketinizde en fazla ${caps.maxItems} kayıt bulunabilir.` }, 422);
    const item = { ...(old ?? { unit: '', minutes: null, stock: 3, credit: '', art: '' }), id, title: f.title, category: f.category, summary: f.summary ?? '', detail: f.detail ?? '', price, status: f.status, image: f.image || null, credit: f.image === old?.image ? old?.credit ?? '' : '', sample: false, attrs: Array.from({ length: 12 }, (_, n) => ({ k: f[`ak${n}`] ?? '', v: f[`av${n}`] ?? '' })).filter((a) => a.k && a.v) };
    if (old) next.items[next.items.indexOf(old)] = item as typeof old; else next.items.push(item as (typeof next.items)[number]);
  } else if (sub === 'sil') next.items = next.items.filter((i) => i.id !== f.id);
  else if (sub === 'sirala' && caps.booking) { const n = next.items.findIndex((i) => i.id === f.id); if (n > 0) next.items.splice(n - 1, 0, ...next.items.splice(n, 1)); }
  else if (sub === 'ayarlar') {
    tab = 'ayarlar'; Object.assign(next.business, { phone: f.phone ?? '', email: f.email ?? '', address: f.address ?? '' }); next.hoursSample = false;
    next.hours = next.hours.map((x) => ({ day: x.day, open: f[`o${x.day}`] || x.open, close: f[`c${x.day}`] || x.close, closed: !!f[`x${x.day}`] }));
    if (caps.booking && f.slot) { next.booking.slotMinutes = Number(f.slot); next.booking.capacity = Number(f.capacity); }
    if (caps.booking && f.tables) next.booking.tables = f.tables.split('\n').map((l) => l.split(',')).filter((x) => x[0]?.trim()).map(([name, s]) => ({ name: name.trim(), seats: Number(s) || 2 }));
  } else return c.notFound();
  let valid: SiteSpec; try { valid = parseSpec(next, 20); } catch { return show(tab, { error: 'Bilgiler geçersiz. Başlık, kategori ve sayısal alanları kontrol edin.', edit: f.id || undefined }, 422); }
  if (Number(f.v) !== d.version) return show(tab, { error: 'İçerik bu arada değişti. Sayfayı yenileyip tekrar deneyin.' }, 409);
  const { data, error } = await db.from('website_demos').update({ spec: valid, previous_spec: spec, version: d.version + 1 }).eq('id', d.id).eq('version', d.version).select('id');
  if (error || !data?.length) return show(tab, { error: 'Kaydedilemedi. Sayfayı yenileyip tekrar deneyin.' }, 409);
  return c.redirect(`${P}/${tab}?tamam=1`, 303);
}

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { composeSite, type BusinessInput } from '../engine/compose.ts';
import { DIRECTIONS, directionFor, type Direction } from '../engine/design.ts';
import { Design, enforcePackage, parseSpec, type SiteSpec } from '../engine/spec.ts';
import { PACKAGE_KEYS, scoreBusiness, sectorOf, SECTORS, SECTOR_KEYS, slugify, type PackageKey, type Sector } from '../shared/domain.ts';
import { followUps, packageAdvice, prioritise, sectorOpportunity, withoutSite, type Biz, type Opp } from '../shared/insights.ts';
import { istanbulNow } from '../engine/booking.ts';
import { ask, carry, designSite, explain, hasLayer, research, testKey, type Ai, type Report } from './ai.ts';
import { db, env, limited, previewToken, Problem, same } from './env.ts';
import { load, mark, need, PROVIDERS, save, type Provider } from './integrations.ts';
import { fillPhotos, searchPhotos } from './pexels.ts';
import * as places from './places.ts';
import { insertSamples } from './samples.ts';
import { checkSite, type Check } from './sitecheck.ts';
import { graph, secretOf, sendMessage, webhook } from './whatsapp.ts';

type V = { Variables: { uid: string; sb: SupabaseClient } };
export const api = new Hono<V>();
const jobs = new Set<string>();
const ip = (c: Context) => c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? 'yerel';
const body = async <T extends z.ZodType>(c: Context, s: T): Promise<z.infer<T>> => { const r = s.safeParse(await c.req.json().catch(() => null)); if (!r.success) throw new Problem('Gönderilen bilgiler eksik veya hatalı: ' + r.error.issues.map((i) => i.path.join('.') || i.message).slice(0, 4).join(', '), 422, 'gecersiz'); return r.data; };
const ok = (e: { message: string } | null, what = 'Veritabanı işlemi tamamlanamadı') => { if (e) { console.error(e.message); throw new Problem(/[çğışöü]/i.test(e.message) ? e.message : `${what}. Tekrar deneyin.`, 500, 'veritabani'); } };

api.onError((e, c) => {
  const p = e instanceof Problem ? e : null; if (!p) console.error(e);
  return c.json({ hata: p?.message ?? 'Beklenmeyen bir hata oluştu. Tekrar deneyin.', kod: p?.kod ?? 'beklenmeyen' }, (p?.status ?? 500) as 500);
});
api.route('/whatsapp/webhook', webhook);
api.get('/config', async (c) => { const { data, error } = await db.rpc('owner_exists'); return c.json({ url: env.url, key: env.publishable, kurulu: !!data, veritabani: !error, kurulumKodu: !!env.setupCode, adres: env.publicUrl }); });
api.post('/setup', async (c) => {
  if (limited(`setup:${ip(c)}`, 8, 9e5) || limited('setup', 40, 9e5)) throw new Problem('Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin.', 429);
  const f = await body(c, z.object({ kod: z.string(), ad: z.string().trim().min(1).max(80), eposta: z.email(), parola: z.string().min(10).max(72) }));
  if (!env.setupCode || !same(f.kod, env.setupCode)) throw new Problem('Kurulum kodu hatalı. Sunucunuzdaki SETUP_CODE değerini girin.', 403);
  if ((await db.rpc('owner_exists')).data) throw new Problem('Kurulum zaten tamamlanmış. Giriş yapın.', 409);
  const { error } = await db.auth.admin.createUser({ email: f.eposta, password: f.parola, email_confirm: true, user_metadata: { full_name: f.ad } });
  if (error) { console.error(error.message); throw new Problem('Hesap oluşturulamadı. E-posta adresini ve veritabanı kurulumunu kontrol edin.', 422); }
  return c.json({ tamam: true });
});

// Parola yenileme: sunucu sahibinin bildiği kurulum koduyla. Kayıtlara dokunmaz, yalnızca parolayı değiştirir.
api.post('/parola-yenile', async (c) => {
  if (limited(`setup:${ip(c)}`, 8, 9e5) || limited('setup', 40, 9e5)) throw new Problem('Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin.', 429);
  const f = await body(c, z.object({ kod: z.string(), parola: z.string().min(10).max(72) }));
  if (!env.setupCode || !same(f.kod.trim(), env.setupCode)) throw new Problem('Kurulum kodu hatalı.', 403);
  const { data: owner } = await db.from('profiles').select('id').limit(1).maybeSingle();
  if (!owner) throw new Problem('Henüz hesap yok. Önce hesabınızı oluşturun.', 409);
  const { data, error } = await db.auth.admin.updateUserById(owner.id, { password: f.parola });
  if (error || !data.user?.email) { console.error(error?.message); throw new Problem('Parola değiştirilemedi. Biraz sonra tekrar deneyin.', 422); }
  return c.json({ eposta: data.user.email });
});

api.use('*', async (c, next) => {
  const t = c.req.header('authorization')?.replace(/^Bearer /, ''); if (!t) throw new Problem('Oturum açmanız gerekiyor.', 401, 'oturum');
  const { data, error } = await db.auth.getUser(t); if (error || !data.user) throw new Problem('Oturumunuzun süresi doldu. Yeniden giriş yapın.', 401, 'oturum');
  c.set('uid', data.user.id); c.set('sb', createClient(env.url, env.publishable, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${t}` } } })); await next();
});
const getBiz = async (c: Context<V>, id: string) => { const { data, error } = await c.var.sb.from('businesses').select('*').eq('id', id).maybeSingle(); ok(error); if (!data) throw new Problem('İşletme bulunamadı.', 404); return data; };
const settings = async (c: Context<V>) => { const { data, error } = await c.var.sb.from('settings').select('*').single(); ok(error); return data!; };
const aiOf = async (c: Context<V>): Promise<Ai> => ({ key: (await need(c.var.uid, 'anthropic')).secret, model: (await settings(c)).ai_model });
/** Uzun işler arka planda sürer; durum satırı veritabanındadır, arayüz oradan izler. */
const background = (id: string, fn: () => Promise<void>, fail: (m: string) => PromiseLike<unknown>) => { jobs.add(id); void fn().catch((e) => fail(explain(e).message)).catch((e) => console.error(e)).finally(() => jobs.delete(id)); };
export async function recover() {
  const m = { status: 'hata', error: 'Sunucu yeniden başladığı için işlem yarıda kaldı. Tekrar başlatın.' };
  await db.from('business_research').update(m).eq('status', 'calisiyor'); await db.from('website_demos').update(m).eq('status', 'uretiliyor');
}

// ───────── Keşif
api.post('/discover', async (c) => {
  const f = await body(c, z.object({ sector: z.enum(SECTOR_KEYS), text: z.string().trim().max(80).default(''), page: z.string().max(4000).optional() }));
  const { secret } = await need(c.var.uid, 'google_places'), s = await settings(c); if (limited(`kesif:${c.var.uid}`, 40, 36e5)) throw new Problem('Bir saatte en fazla 40 arama yapabilirsiniz.', 429);
  const r = await places.search(secret, { ...f, city: s.target_city, lat: s.target_lat, lng: s.target_lng, radius: s.target_radius_m });
  const ids = r.rows.map((x) => x.google_place_id), { data, error } = ids.length ? await c.var.sb.from('businesses').select('id,google_place_id').in('google_place_id', ids) : { data: [], error: null }; ok(error);
  const saved = new Map((data ?? []).map((x) => [x.google_place_id, x.id])); return c.json({ rows: r.rows.map((x) => ({ ...x, kayitli: saved.get(x.google_place_id) ?? null })), next: r.next });
});
api.get('/places/photo', async (c) => { const { secret } = await need(c.var.uid, 'google_places'), r = await places.photo(secret, c.req.query('name') ?? '', Number(c.req.query('w'))); return c.body(await r.arrayBuffer(), 200, { 'Content-Type': r.headers.get('content-type') ?? 'image/jpeg', 'Cache-Control': 'private, max-age=3600' }); });
api.post('/businesses/:id/refresh', async (c) => {
  const b = await getBiz(c, c.req.param('id')); if (!b.google_place_id) throw new Problem('Bu kayıt Google üzerinden eklenmemiş.', 422);
  const { secret } = await need(c.var.uid, 'google_places'), n = await places.details(secret, b.google_place_id, sectorOf(b.sector), b.city);
  const same_ = n.website === b.website, status = same_ ? b.website_status : n.website_status, row = { ...n, instagram: n.instagram ?? b.instagram, website_status: status };
  const { error } = await c.var.sb.from('businesses').update({ ...row, ...scoreBusiness(row), ...(same_ ? {} : { website_check: null, website_checked_at: null }) }).eq('id', b.id); ok(error); return c.json({ tamam: true });
});
api.post('/businesses/:id/site-check', async (c) => {
  if (limited(`kontrol:${c.var.uid}`, 60, 6e5)) throw new Problem('Çok sık kontrol yaptınız. Birkaç dakika sonra tekrar deneyin.', 429);
  const b = await getBiz(c, c.req.param('id')); if (b.is_sample) throw new Problem('Örnek kayıtlarda site kontrolü yapılmaz.', 422);
  const r = await checkSite(b.website), { error } = await c.var.sb.from('businesses').update({ website_check: r, website_checked_at: new Date().toISOString(), website_status: r.status, ...scoreBusiness({ ...b, website_status: r.status }) }).eq('id', b.id); ok(error); return c.json(r);
});
api.post('/businesses/:id/research', async (c) => {
  const b = await getBiz(c, c.req.param('id')); if (b.is_sample) throw new Problem('Örnek kayıtlar gerçek işletme değildir; araştırılamaz.', 422);
  const ai = await aiOf(c), { data: run } = await c.var.sb.from('business_research').select('id').eq('business_id', b.id).eq('status', 'calisiyor').limit(1); if (run?.length) throw new Problem('Bu işletme için araştırma zaten sürüyor.', 409);
  const { data: r, error } = await c.var.sb.from('business_research').insert({ business_id: b.id, model: ai.model }).select('id').single(); ok(error);
  background(r!.id, async () => {
    const check = (b.website && !b.website_check?.text ? await checkSite(b.website) : b.website_check) as Check | null, out = await research(ai, b, check);
    const row = { ...b, website_status: check?.status ?? b.website_status, instagram: b.instagram ?? out.report.instagram };
    ok((await db.from('businesses').update({ instagram: row.instagram, services: b.services || out.report.sunulan_hizmetler.join(', '), website_check: check, website_status: row.website_status, ...scoreBusiness(row) }).eq('id', b.id)).error);
    ok((await db.from('business_research').update({ status: 'tamam', report: out.report, sources: out.sources }).eq('id', r!.id)).error);
  }, (m) => db.from('business_research').update({ status: 'hata', error: m }).eq('id', r!.id));
  return c.json({ id: r!.id }, 202);
});

// ───────── Demolar
type Demo = { id: string; owner_id: string; business_id: string; package_key: PackageKey; slug: string; status: string; spec: unknown; version: number; access_token: string; expires_at: string | null };
const getDemo = async (c: Context<V>, id: string) => { const { data, error } = await c.var.sb.from('website_demos').select('*').eq('id', id).maybeSingle(); ok(error); if (!data) throw new Problem('Demo bulunamadı.', 404); return data as Demo; };
async function pick(c: Context<V>, sector: Sector, pack: PackageKey, id?: string): Promise<{ dir: Direction; locked: boolean }> {
  if (!id) return { dir: directionFor(sector, pack), locked: false };
  if (/^[0-9a-f-]{36}$/.test(id)) { const { data } = await c.var.sb.from('website_templates').select('design').eq('id', id).maybeSingle(); if (!data) throw new Problem('Şablon bulunamadı.', 404); return { dir: { ...directionFor(sector, pack), ...Design.parse(data.design) }, locked: true }; }
  const d = DIRECTIONS.find((x) => x.direction === id); if (!d) throw new Problem('Şablon bulunamadı.', 404);
  return { dir: { ...d, recipe: d.sector === sector && d.tier === pack ? d.recipe : directionFor(sector, pack).recipe }, locked: true };
}
const clean = (s: SiteSpec, sector: Sector): SiteSpec => (s.design.hero === 'katman' && !hasLayer(sector, s.pack) ? enforcePackage({ ...s, design: { ...s.design, hero: 'studyo' } }) : s);
const Make = z.object({ businessId: z.uuid(), pack: z.enum(PACKAGE_KEYS), template: z.string().max(80).optional(), notes: z.string().trim().max(1500).default(''), ai: z.boolean().default(true) });
function produce(c: Context<V>, demo: { id: string; version: number }, b: Record<string, unknown> & BusinessInput & { id: string; sector: string; website_status: string }, f: z.infer<typeof Make>, ai: Ai | null, maxPages: number, old: SiteSpec | null) {
  const sector = sectorOf(b.sector), uid = c.var.uid;
  background(demo.id, async () => {
    const { dir, locked } = await pick(c, sector, f.pack, f.template), base = clean(composeSite(b, sector, f.pack, { direction: dir, seed: demo.version, maxPages }), sector); let spec = base;
    if (ai) { const { data: r } = await db.from('business_research').select('report').eq('business_id', b.id).eq('status', 'tamam').order('created_at', { ascending: false }).limit(1).maybeSingle(); spec = await designSite(ai, b, sector, f.pack, { base, direction: dir, lockDesign: locked, report: r?.report as Report | undefined, notes: f.notes, previous: old }); }
    const px = await load(uid, 'pexels').catch(() => null); if (px) spec = await fillPhotos(px.secret, spec).catch((e) => { console.error('pexels', e); return spec; });
    spec = carry(spec, old);
    ok((await db.from('website_demos').update({ status: 'taslak', spec, previous_spec: old, version: demo.version + 1, generator: ai ? 'yapay_zeka' : 'motor', error: null }).eq('id', demo.id)).error);
  }, (m) => db.from('website_demos').update(old ? { status: 'taslak', error: m } : { status: 'hata', error: m }).eq('id', demo.id));
}
const pkg = async (c: Context<V>, k: PackageKey) => { const { data, error } = await c.var.sb.from('packages').select('price,max_pages').eq('key', k).single(); ok(error); return data!; };
api.post('/demos', async (c) => {
  const f = await body(c, Make), b = await getBiz(c, f.businessId), ai = f.ai ? await aiOf(c) : null, p = await pkg(c, f.pack); await pick(c, sectorOf(b.sector), f.pack, f.template);
  const row = { business_id: b.id, package_key: f.pack, package_price: p.price }; let d: { id: string; version: number } | null = null;
  for (let i = 0; i < 4 && !d; i++) { const slug = `${slugify(b.name)}-${crypto.randomUUID().slice(0, 6)}`, { data, error } = await c.var.sb.from('website_demos').insert({ ...row, slug }).select('id,version').single(); if (error?.code !== '23505') ok(error); d = data; }
  if (!d) throw new Problem('Demo adresi oluşturulamadı. Tekrar deneyin.', 500);
  await c.var.sb.from('opportunities').update({ package_key: f.pack }).eq('business_id', b.id).is('package_key', null);
  produce(c, d, b, f, ai, p.max_pages, null); return c.json({ id: d.id }, 202);
});
api.post('/demos/:id/regenerate', async (c) => {
  const d = await getDemo(c, c.req.param('id')), f = await body(c, Make.omit({ businessId: true })), b = await getBiz(c, d.business_id), ai = f.ai ? await aiOf(c) : null, p = await pkg(c, f.pack);
  if (d.status === 'yayinda') throw new Problem('Yayındaki site yeniden oluşturulamaz. Önce yayından kaldırın.', 409); await pick(c, sectorOf(b.sector), f.pack, f.template);
  const { data, error } = await c.var.sb.from('website_demos').update({ status: 'uretiliyor', error: null, package_key: f.pack, package_price: p.price, customer_approved_at: null, customer_approval_note: null }).eq('id', d.id).neq('status', 'uretiliyor').select('id'); ok(error); if (!data?.length) throw new Problem('Bu demo zaten üretiliyor.', 409);
  // Teklif henüz verilmediyse müşterinin sunulan paketi de demoyla birlikte değişir.
  if (f.pack !== d.package_key) ok((await c.var.sb.from('opportunities').update({ package_key: f.pack }).eq('business_id', b.id).eq('package_key', d.package_key).is('offer_price', null)).error);
  let old: SiteSpec | null = null; try { old = d.spec ? parseSpec(d.spec, 20) : null; } catch { /* bozuk tanım yerine sıfırdan üretilir */ }
  produce(c, d, b, { ...f, businessId: b.id }, ai, p.max_pages, old); return c.json({ id: d.id }, 202);
});
api.patch('/demos/:id', async (c) => {
  const d = await getDemo(c, c.req.param('id')), f = await body(c, z.object({ spec: z.unknown(), version: z.number().int() })), p = await pkg(c, d.package_key); let spec: SiteSpec;
  try { spec = parseSpec(f.spec, p.max_pages); } catch (e) { const i = (e as z.ZodError).issues?.[0]; throw new Problem(`Kaydedilemedi: ${i ? i.path.join(' › ') + ' alanı geçersiz.' : (e as Error).message}`, 422); }
  if (spec.pack !== d.package_key) throw new Problem('Paket yalnızca "Paketi değiştir" ile değişir.', 422);
  const { data, error } = await c.var.sb.from('website_demos').update({ spec, previous_spec: d.spec, version: d.version + 1 }).eq('id', d.id).eq('version', f.version).neq('status', 'uretiliyor').select('version'); ok(error);
  if (!data?.length) throw new Problem('Demo bu arada değişti. Sayfayı yenileyip tekrar deneyin.', 409); return c.json({ version: data[0].version });
});
api.post('/demos/:id/undo', async (c) => {
  const d = await getDemo(c, c.req.param('id')) as Demo & { previous_spec: unknown }; if (!d.previous_spec) throw new Problem('Geri alınacak bir sürüm yok.', 409); if (d.status === 'uretiliyor') throw new Problem('Demo üretilirken geri alınamaz.', 409);
  const spec = parseSpec(d.previous_spec, 20), p = await pkg(c, spec.pack); ok((await c.var.sb.from('website_demos').update({ spec, previous_spec: d.spec, version: d.version + 1, package_key: spec.pack, package_price: p.price }).eq('id', d.id)).error); return c.json({ tamam: true });
});
const shareUrl = (d: { slug: string; access_token: string }) => `${env.publicUrl}/d/${d.slug}?e=${d.access_token}`;
api.get('/demos/:id/links', async (c) => { const d = await getDemo(c, c.req.param('id')); return c.json({ onizleme: `/d/${d.slug}?o=${previewToken(d.id)}`, paylasim: ['paylasildi', 'onaylandi'].includes(d.status) ? shareUrl(d) : null }); });
api.post('/demos/:id/status', async (c) => {
  const d = await getDemo(c, c.req.param('id')), f = await body(c, z.object({ to: z.enum(['paylas', 'kapat', 'onay', 'yayinla', 'yayindan_kaldir']), days: z.number().int().min(1).max(180).optional(), note: z.string().trim().max(500).default(''), domain: z.string().trim().toLowerCase().max(200).default('') }));
  const now = new Date(), need_ = (l: string[], m: string) => { if (!l.includes(d.status)) throw new Problem(m, 409); }; let row: Record<string, unknown>;
  if (f.to === 'paylas') { need_(['taslak', 'paylasildi', 'onaylandi'], 'Bu demo şu an paylaşılamaz.'); row = { status: d.status === 'onaylandi' ? 'onaylandi' : 'paylasildi', expires_at: new Date(+now + (f.days ?? (await settings(c)).demo_expiry_days) * 864e5).toISOString() }; }
  else if (f.to === 'kapat') { need_(['paylasildi', 'onaylandi'], 'Bu demo paylaşımda değil.'); row = { status: 'taslak', access_token: crypto.randomUUID().replaceAll('-', '').slice(0, 24), customer_approved_at: null }; }
  else if (f.to === 'onay') { need_(['paylasildi'], 'Müşteri onayı yalnızca paylaşılan demo için kaydedilir.'); if (!f.note) throw new Problem('Onayın nasıl alındığını yazın (ör. telefonla, WhatsApp mesajıyla).', 422); row = { status: 'onaylandi', customer_approved_at: now.toISOString(), customer_approval_note: f.note }; }
  else if (f.to === 'yayinla') {
    need_(['onaylandi'], 'Site ancak müşteri onayı kaydedildikten sonra yayına alınır.'); const host = f.domain.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
    if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(host) || host === new URL(env.publicUrl).hostname) throw new Problem('Geçerli bir alan adı yazın (ör. isletmeadi.com.tr).', 422);
    const spec = parseSpec(d.spec, 20); if (spec.items.some((i) => i.sample)) throw new Problem('Sitede hâlâ örnek içerik var. Yayına almadan önce düzenleme ekranından gerçek ürün ve hizmetleri girin.', 422, 'ornek_icerik'); if (spec.hoursSample) throw new Problem('Çalışma saatleri hâlâ örnek. Düzenleme ekranından gerçek saatleri girin.', 422, 'ornek_icerik');
    row = { status: 'yayinda', custom_domain: host, published_at: now.toISOString() };
  } else { need_(['yayinda'], 'Bu site yayında değil.'); row = { status: 'onaylandi', published_at: null, custom_domain: null }; }
  const { data, error } = await c.var.sb.from('website_demos').update(row).eq('id', d.id).eq('status', d.status).select('*').maybeSingle(); if (error?.code === '23505') throw new Problem('Bu alan adı başka bir sitede kullanılıyor.', 409); ok(error); if (!data) throw new Problem('Demo durumu bu arada değişti. Yenileyin.', 409);
  return c.json({ paylasim: ['paylasildi', 'onaylandi'].includes(data.status) ? shareUrl(data) : null });
});
api.get('/stock-photos', async (c) => c.json(await searchPhotos((await need(c.var.uid, 'pexels')).secret, (c.req.query('q') ?? '').slice(0, 80))));

// ───────── Mesajlar
api.post('/messages/compose', async (c) => {
  const f = await body(c, z.object({ businessId: z.uuid(), demoId: z.uuid().nullable().default(null), ai: z.boolean().default(false), kind: z.enum(['ilk', 'takip', 'fiyat']).default('ilk') })), b = await getBiz(c, f.businessId), s = await settings(c);
  if (b.opted_out_at) throw new Problem('Bu işletme mesaj almak istemediğini bildirdi.', 409, 'ret');
  let link = ''; if (f.demoId) { const d = await getDemo(c, f.demoId); if (d.business_id !== b.id) throw new Problem('Demo bu işletmeye ait değil.', 422); if (!['paylasildi', 'onaylandi'].includes(d.status)) throw new Problem('Önce demoyu inceleyip paylaşıma açın.', 409, 'paylasim'); link = shareUrl(d); }
  const label = SECTORS[sectorOf(b.sector)].label.toLocaleLowerCase('tr'), fill = (t: string) => t.replaceAll('{isletme}', b.name).replaceAll('{ajans}', s.contact_name ? `${s.contact_name}, ${s.agency_name}` : s.agency_name).replaceAll('{ilce}', b.city).replaceAll('{sektor}', label).replace(/[^\n]*\{demo\}[^\n]*/, (l: string) => (link ? l.replace('{demo}', link) : '')).replace(/\n{3,}/g, '\n\n').trim();
  const opt = '\n\nBu tür mesajları almak istemiyorsanız RET yazmanız yeterlidir.', T = { ilk: s.message_template as string, takip: `Merhaba, {isletme} için hazırladığımız örnek web sitesiyle ilgili yazmıştık. İnceleme fırsatınız oldu mu?\n\n{demo}\n\nSorunuz varsa memnuniyetle yanıtlarım.${opt}`, fiyat: `Merhaba, {isletme} için hazırladığımız örnek siteyi yayına hazırlayabiliriz. Alan adı ve ilk yıl barındırma pakete dahildir.\n\n{demo}\n\nUygun olduğunuz bir saatte kısaca görüşelim mi?${opt}` };
  if (!link && f.kind === 'ilk') T.ilk = T.ilk.replace(/\n[^\n]*(hazırladık|inceleyebilirsiniz)[^\n]*/g, '');
  if (!f.ai) return c.json({ body: fill(T[f.kind]) });
  const { data: r } = await c.var.sb.from('business_research').select('report').eq('business_id', b.id).eq('status', 'tamam').order('created_at', { ascending: false }).limit(1).maybeSingle();
  try {
    const t = await ask(await aiOf(c), 'Bir dijital ajansın tek bir işletmeye yazacağı WhatsApp mesajını hazırla. Yalnızca mesaj metnini döndür. En çok 90 kelime, saygılı ve sıcak bir dil, emoji yok. İşletmeyi eleştirme, baskı kurma, fiyat yazma. İşletmeye özel tek bir somut ayrıntı kullan; yalnızca verilen bilgilerden seç. Demo bağlantısı verildiyse {demo} yer tutucusunu kendi satırında bir kez kullan; verilmediyse demo veya tasarım hazırlandığını söyleme. Vazgeçme cümlesini ekleme, sistem ekler.', [{ role: 'user', content: JSON.stringify({ amac: { ilk: 'ilk tanışma', takip: 'daha önce yazılmıştı, kibar hatırlatma', fiyat: 'görüşme daveti' }[f.kind], gonderen: s.contact_name, ajans: s.agency_name, isletme: b.name, sektor: label, ilce: b.city, google_puani: b.rating, yorum_sayisi: b.rating_count, site_durumu: b.website_status, demo_var: !!link, rapor: r?.report ?? null }) }], 'medium');
    let m = t.replaceAll('{demo}', link).trim(); if (link && !m.includes(link)) m += '\n\n' + link; return c.json({ body: m + opt });
  } catch (e) { throw explain(e); }
});
api.post('/messages/:id/send', async (c) => c.json(await sendMessage(c.var.uid, c.req.param('id'))));

// ───────── Entegrasyonlar
const isProvider = (s: string): Provider => { if (!(PROVIDERS as readonly string[]).includes(s)) throw new Problem('Bilinmeyen servis.', 404); return s as Provider; };
async function test(uid: string, p: Provider, model: string) {
  const { secret, config } = await need(uid, p);
  try {
    if (p === 'anthropic') await testKey({ key: secret, model }); else if (p === 'google_places') await places.google(secret, 'places:searchText', 'places.id', { textQuery: 'Çerkezköy', pageSize: 1 });
    else if (p === 'pexels') await searchPhotos(secret, 'car'); else await graph(secretOf(secret).token, `${config.phone_number_id}?fields=display_phone_number,verified_name`);
    await mark(uid, p, null); return { calisiyor: true, mesaj: 'Bağlantı çalışıyor.' };
  } catch (e) { const m = explain(e).message; await mark(uid, p, m); return { calisiyor: false, mesaj: m }; }
}
api.put('/integrations/:p', async (c) => {
  const p = isProvider(c.req.param('p')), f = await body(c, z.object({ secret: z.string().trim().max(1000).default(''), app_secret: z.string().trim().max(200).default(''), config: z.record(z.string().max(40), z.string().trim().max(200)).default({}) })), old = await load(c.var.uid, p).catch(() => null);
  let secret: string | null = f.secret || null; const hint = f.secret ? '••••' + f.secret.slice(-4) : '';
  if (!secret && !old) throw new Problem('Anahtarı girin.', 422);
  if (p === 'whatsapp') { if (!/^\d{5,25}$/.test(f.config.phone_number_id ?? '')) throw new Problem('Telefon numarası kimliği (Phone number ID) yalnızca rakamlardan oluşur.', 422); const o = old ? secretOf(old.secret) : null, app = f.app_secret || o?.app_secret; if (!app) throw new Problem('Uygulama gizli anahtarını (App secret) girin.', 422); f.config.verify_token = o?.verify_token ?? crypto.randomUUID().replaceAll('-', ''); secret = JSON.stringify({ token: f.secret || o!.token, app_secret: app, verify_token: f.config.verify_token }); }
  if (p === 'anthropic' && f.secret && !f.secret.startsWith('sk-ant-')) throw new Problem('Anthropic anahtarları "sk-ant-" ile başlar. Anahtarı kontrol edin.', 422);
  await save(c.var.uid, p, secret, f.config, hint || (p === 'whatsapp' && old ? '••••' + secretOf(old.secret).token.slice(-4) : '')); return c.json(await test(c.var.uid, p, (await settings(c)).ai_model));
});
api.post('/integrations/:p/test', async (c) => c.json(await test(c.var.uid, isProvider(c.req.param('p')), (await settings(c)).ai_model)));
api.delete('/integrations/:p', async (c) => { ok((await db.from('integrations').delete().eq('owner_id', c.var.uid).eq('provider', isProvider(c.req.param('p')))).error); return c.json({ tamam: true }); });

// ───────── Asistan
api.post('/assistant', async (c) => {
  const f = await body(c, z.object({ messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(4000) })).min(1).max(20) })); if (f.messages[0].role !== 'user' || f.messages.at(-1)!.role !== 'user') throw new Problem('Bir soru yazın.', 422);
  if (limited(`asistan:${c.var.uid}`, 40, 36e5)) throw new Problem('Bir saatte en fazla 40 soru sorabilirsiniz.', 429);
  const ai = await aiOf(c), sb = c.var.sb, [b, o, s, p] = await Promise.all([sb.from('businesses').select('*').eq('is_sample', false).eq('hidden', false).order('potential_score', { ascending: false }).limit(1000), sb.from('opportunities').select('*'), sb.from('sales').select('agreed_price,paid_amount,payment_status,package_key,sold_at,businesses!inner(name,is_sample)').eq('businesses.is_sample', false), sb.from('packages').select('key,name,price,max_pages')]); ok(b.error ?? o.error ?? s.error ?? p.error);
  const biz = b.data as Biz[], opps = o.data as Opp[], st = new Map(opps.map((x) => [x.business_id, x])), line = (x: Biz) => ({ ad: x.name, sektor: SECTORS[sectorOf(x.sector)].label, site: x.website_status, oncelik: x.priority, puan: x.potential_score, google: x.rating, yorum: x.rating_count, asama: st.get(x.id)?.stage, onerilen_paket: packageAdvice(x).key, onerilen_tasarim: packageAdvice(x).design });
  const data = { bugun: istanbulNow().date, isletme_sayisi: biz.length, once_ulasilacaklar: prioritise(biz, opps).slice(0, 40).map(line), sitesi_olmayan_sayisi: withoutSite(biz).length, takip_bekleyenler: followUps(biz, opps, istanbulNow().date).slice(0, 30).map((x) => ({ ad: x.b.name, neden: x.reason, asama: x.o.stage })), sektorler: sectorOpportunity(biz, opps), satislar: s.data, paketler: p.data };
  try { return c.json({ answer: await ask(ai, `Sen tek kişilik bir web tasarım ajansının satış asistanısın. Yalnızca aşağıdaki kayıtlara dayan; veride yoksa bunu söyle. Yanıtın kısa olsun, işletmeleri adıyla an, gerekçeyi bir cümleyle ver. Düz metin yaz, gerekiyorsa "- " ile liste yap.\n\nKayıtlar:\n${JSON.stringify(data)}`, f.messages) }); } catch (e) { throw explain(e); }
});
api.post('/samples', async (c) => { await insertSamples(c.var.sb); return c.json({ tamam: true }, 201); });
api.get('/durum', (c) => c.json({ suren: jobs.size }));

// Açıkça "örnek" işaretli bir oto galeri kaydı ve üç paketin demosunu oluşturur. Tekrar çalıştırılabilir; yalnızca örnek kaydı yeniler.
import { composeSite } from '../engine/compose.ts';
import { PACKAGE_KEYS } from '../shared/domain.ts';
import { db, env, previewToken } from '../server/env.ts';
const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message); };
let { data: p } = await db.from('profiles').select('id').limit(1).maybeSingle();
if (!p) { const { data, error } = await db.auth.admin.createUser({ email: 'ornek@yerel.test', password: crypto.randomUUID(), email_confirm: true }); fail(error); p = { id: data.user!.id }; }
const owner_id = p!.id, biz = { name: 'Örnek Oto Galeri', city: 'Çerkezköy', phone: '0500 000 00 00', address: 'Gazi Mustafa Kemal Paşa Mah., Çerkezköy / Tekirdağ' };
fail((await db.from('businesses').delete().eq('owner_id', owner_id).eq('is_sample', true).eq('name', biz.name)).error);
const { data: b, error } = await db.from('businesses').insert({ ...biz, owner_id, sector: 'oto_galeri', source: 'ornek', is_sample: true, website_status: 'yok' }).select('id').single(); fail(error);
for (const key of PACKAGE_KEYS) {
  const { data: d, error: e } = await db.from('website_demos').insert({ owner_id, business_id: b!.id, package_key: key, slug: `ornek-oto-galeri-${key}`, status: 'taslak', version: 1, spec: composeSite(biz, 'oto_galeri', key) }).select('id,slug,panel_code').single(); fail(e);
  console.log(`${key}\t${env.publicUrl}/d/${d!.slug}?o=${previewToken(d!.id, 864e5)}\tpanel: ${d!.panel_code}`);
}

// Üç paketin oto galeri örneğini sunucusuz gezilebilen dosyalara çevirir (formlar kapalıdır). Kullanım: tsx scripts/export-static.ts <klasör>
import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { composeSite } from '../engine/compose.ts';
import { FACES } from '../engine/design.ts';
import { render } from '../engine/render.ts';
import { CAPS } from '../engine/spec.ts';
import { PACKAGE_KEYS } from '../shared/domain.ts';
const out = path.resolve(process.argv[2] ?? 'dist-demo'), require = createRequire(import.meta.url), biz = { name: 'Örnek Oto Galeri', city: 'Çerkezköy', phone: '0500 000 00 00', address: 'Gazi Mustafa Kemal Paşa Mah., Çerkezköy / Tekirdağ' };
await mkdir(`${out}/_site/font`, { recursive: true });
for (const f of ['site.css', 'site.js', 'foto']) await cp(path.resolve(import.meta.dirname, '../public-site', f), `${out}/_site/${f}`, { recursive: true });
const fonts = new Set<string>();
for (const pack of PACKAGE_KEYS) {
  const spec = composeSite(biz, 'oto_galeri', pack); await mkdir(`${out}/${pack}`, { recursive: true });
  const paths = [...spec.pages.map((p) => p.slug), ...(CAPS[pack].details ? spec.items.map((i) => `araclar/${i.id}`) : [])];
  for (const p of paths) {
    const { html } = render(spec, p, { base: '', origin: 'https://ornek.invalid', mode: 'statik', assets: '..', notice: 'Tasarım ön izlemesi. Araç, fiyat ve bilgiler örnektir; formlar burada gönderim yapmaz.' });
    for (const m of html.matchAll(/_site\/font\/([a-z0-9-]+\.woff2)/g)) fonts.add(m[1]);
    await writeFile(`${out}/${pack}/${p ? p.replaceAll('/', '--') : 'index'}.html`, html);
  }
  console.log(pack, paths.length, 'sayfa');
}
for (const f of fonts) { const face = Object.values(FACES).find((x) => [x.file, x.italic].some((n) => n && ['latin', 'latin-ext'].some((s) => `${n.replace('%s', s)}.woff2` === f)))!; await cp(path.join(path.dirname(require.resolve(`${face.pkg}/package.json`)), 'files', f), `${out}/_site/font/${f}`); }
console.log((await readdir(`${out}/_site/foto`)).length, 'görsel', fonts.size, 'yazı tipi');

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { composeSite } from '../engine/compose.ts';
import { DIRECTIONS } from '../engine/design.ts';
import { render } from '../engine/render.ts';
import { Design } from '../engine/spec.ts';
import { PACKAGE_KEYS, SECTORS, sectorOf, type PackageKey } from '../shared/domain.ts';
import { api, recover } from './api.ts';
import { db, env } from './env.ts';
import { site } from './site.ts';
const app = new Hono(), dist = path.resolve(import.meta.dirname, '../dist'), own = new URL(env.publicUrl).hostname;
app.get('/saglik', (c) => c.json({ durum: 'calisiyor' }));
app.use('*', bodyLimit({ maxSize: 512 * 1024, onError: (c) => c.json({ hata: 'Gönderilen veri çok büyük.', kod: 'buyuk' }, 413) }));
/** Müşteri alan adından gelen istekler panele ve API'ye hiç ulaşmaz; doğrudan site katmanına gider. */
app.use('*', async (c, next) => { const h = (c.req.header('host') ?? '').split(':')[0].toLowerCase(); if (h !== own && h.includes('.') && !/^[\d.]+$/.test(h) && !h.endsWith('.onrender.com')) return site.fetch(c.req.raw); await next(); });
app.route('/api', api);
/** Şablon vitrini: yalnızca örnek içerik gösterir, müşteri verisi taşımaz. */
app.get('/sablon/:id/*', async (c) => {
  const id = c.req.param('id'); let d = DIRECTIONS.find((x) => x.direction === id);
  if (!d && /^[0-9a-f-]{36}$/.test(id)) { const { data } = await db.from('website_templates').select('design,sector').eq('id', id).maybeSingle(); if (data) { const g = Design.safeParse(data.design); if (g.success) { const tier = (PACKAGE_KEYS as readonly string[]).includes(data.design.tier) ? (data.design.tier as PackageKey) : 'baslangic'; d = { ...DIRECTIONS.find((x) => x.sector === sectorOf(data.sector) && x.tier === tier)!, ...g.data }; } } }
  if (!d) return c.notFound();
  const base = `/sablon/${id}`, r = render(composeSite({ name: `Örnek ${SECTORS[d.sector].label}`, city: 'Çerkezköy', phone: '0500 000 00 00', address: 'Çerkezköy / Tekirdağ' }, d.sector, d.tier, { direction: d }), c.req.path.slice(base.length) || '/', { base, origin: env.publicUrl, mode: 'demo' });
  return c.html(r.html, r.status as 200, { 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'SAMEORIGIN', 'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; font-src 'self'; connect-src 'self'; frame-src https://www.google.com; form-action 'none'; base-uri 'none'; frame-ancestors 'self'" });
});
app.all('/d/*', (c) => site.fetch(c.req.raw)); app.get('/_site/*', (c) => site.fetch(c.req.raw)); app.get('/robots.txt', (c) => c.text('User-agent: *\nDisallow: /\n'));
const TYPES: Record<string, string> = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp' };
app.get('*', async (c) => {
  const p = c.req.path; if (/^\/assets\/[\w.-]+$/.test(p)) try { return c.body(await readFile(path.join(dist, p)), 200, { 'Content-Type': TYPES[path.extname(p)] ?? 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' }); } catch { return c.notFound(); }
  const h = await readFile(path.join(dist, 'index.html'), 'utf8').catch(() => null); if (!h) return c.text('Panel henüz derlenmemiş. "npm run build" çalıştırın.', 503);
  const s = env.url; return c.html(h, 200, { 'Cache-Control': 'no-cache', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob: ${s}; font-src 'self'; connect-src 'self' ${s}; frame-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'` });
});
app.onError((e, c) => { console.error(e); return c.text('Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.', 500); });
await recover();
serve({ fetch: app.fetch, port: env.port }, (i) => console.log(`Esnaf AI Studio: http://127.0.0.1:${i.port}`));

import { describe, expect, it } from 'vitest';
import { composeSite } from '../../engine/compose.ts';
import { roomsLeft, slotsFor, validDate } from '../../engine/booking.ts';
import { DIRECTIONS, contrast, inkOn, readable } from '../../engine/design.ts';
import { render } from '../../engine/render.ts';
import { CAPS, parseSpec } from '../../engine/spec.ts';
import { PACKAGE_KEYS, SECTOR_KEYS, normalizePhone, slugify } from '../../shared/domain.ts';
const ctx = { base: '/d/x', origin: 'https://a.test', mode: 'demo' as const }, biz = { name: 'Deneme & <b>Oto</b>', city: 'Çerkezköy', phone: '0532 111 22 33' };
describe('site üretimi', () => {
  for (const s of SECTOR_KEYS) for (const p of PACKAGE_KEYS) it(`${s}/${p}: sınırlar, sayfalar ve bağlantılar`, () => {
    const spec = composeSite(biz, s, p), c = CAPS[p];
    expect(spec.pages.length).toBeLessThanOrEqual(c.maxPages); expect(new Set(spec.pages.map((x) => x.slug)).size).toBe(spec.pages.length);
    const links = new Set<string>();
    for (const pg of spec.pages) { const r = render(spec, pg.slug, ctx); expect(r.status).toBe(200); expect(r.html).not.toContain('<b>Oto</b>'); expect(r.html).not.toMatch(/undefined|NaN|\{ad\}|\{ilce\}/); expect((r.html.match(/<h1/g) ?? []).length, pg.slug).toBe(1); for (const m of r.html.matchAll(/href="\/d\/x([^"?#]*)/g)) links.add(m[1]); }
    for (const l of links) if (l !== '/yonetim') expect(render(spec, l, ctx).status, l).toBe(200);
    const all = spec.pages.map((x) => render(spec, x.slug, ctx).html).join('');
    expect(all.includes('data-book=')).toBe(c.booking); expect(all.includes('data-filter')).toBe(c.filters); expect(all.includes('/yonetim')).toBe(c.panel); expect(all.includes('data-loan') || all.includes('data-rfq')).toBe(c.tools); expect(all.includes('ld+json')).toBe(c.seo === 'gelismis');
  });
  it('üst paketin özelliği alt pakete sızamaz', () => { const x = composeSite(biz, 'oto_galeri', 'premium'), low = parseSpec({ ...x, pack: 'baslangic' }); expect(low.pages.length).toBe(5); expect(low.pages.flatMap((p) => p.sections.map((s) => s.type))).not.toContain('booking'); expect(CAPS.baslangic.heroes).toContain(low.design.hero); });
  it('48 yönün metin ve düğme kontrastı yeterli', () => { for (const d of DIRECTIONS) { const p = d.palette; expect(contrast(p.ink, p.bg), d.name).toBeGreaterThan(7); expect(contrast(readable(p.accent, p.bg), p.bg), d.name).toBeGreaterThanOrEqual(4.5); expect(contrast(inkOn(p.accent), p.accent), d.name).toBeGreaterThanOrEqual(4.4); } });
});
describe('randevu', () => {
  const s = composeSite(biz, 'oto_galeri', 'premium'), now = { date: '2027-01-04', minutes: 600 };
  it('kapalı gün, geçmiş ve ileri tarih', () => { expect(slotsFor(s, '2027-01-10', [], now)).toEqual([]); expect(slotsFor(s, '2027-01-03', [], now)).toEqual([]); expect(slotsFor(s, '2027-06-01', [], now)).toEqual([]); expect(validDate('2027-02-30')).toBe(false); });
  it('geçen ve dolu saatler', () => { const l = slotsFor(s, '2027-01-04', [{ slot_date: '2027-01-04', slot_time: '11:00', item: 'k1', details: {} }], now); expect(l[0].time).toBe('10:30'); expect(l.find((x) => x.time === '11:00')!.free).toEqual([]); expect(l.at(-1)!.time).toBe('18:30'); });
  it('konaklama çakışması', () => { const b = [{ slot_date: '2027-01-05', slot_time: null, item: 'a', details: { checkout: '2027-01-08' } }]; expect(roomsLeft(1, 'a', '2027-01-07', '2027-01-09', b)).toBe(0); expect(roomsLeft(1, 'a', '2027-01-08', '2027-01-09', b)).toBe(1); });
});
it('telefon ve adres', () => { expect(normalizePhone('0532 111 22 33')).toBe('905321112233'); expect(normalizePhone('12')).toBeNull(); expect(slugify('Şöför Işık Ğ.')).toBe('sofor-isik-g'); });

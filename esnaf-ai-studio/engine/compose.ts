import { slugify, type PackageKey, type Sector } from '../shared/domain.ts';
import { PACKS } from './content.ts';
import { directionFor, type Direction } from './design.ts';
import { CAPS, enforcePackage, Design, SECTION_TYPES, SiteSpec, type Page, type SectionType } from './spec.ts';

export type BusinessInput = { name: string; city: string; phone?: string | null; address?: string | null; maps_url?: string | null; instagram?: string | null; lat?: number | null; lng?: number | null; rating?: number | null; rating_count?: number | null };

export function pagesFor(sector: Sector, pack: PackageKey, recipe: string): Page[] {
  const p = PACKS[sector], c = CAPS[pack];
  const S = (type: SectionType, title = '', text = '', limit?: number) => ({ type, title, text, limit });
  const home = recipe.split(' ').filter((x): x is SectionType => (SECTION_TYPES as readonly string[]).includes(x)).map((t) => S(t, '', '', t === 'catalog' ? (pack === 'baslangic' ? 6 : 4) : t === 'gallery' ? 5 : undefined));
  const pages: (Page | false)[] = [
    { slug: '', title: 'Ana Sayfa', description: '', nav: false, sections: [S('hero'), ...home, S('location')] },
    { slug: p.slugs.catalog, title: p.labels.catalog, description: p.catalogText, nav: true, sections: [S('text', p.catalogTitle, p.catalogText), S('catalog'), S('cta')] },
    c.tools && { slug: 'hesapla-karsilastir', title: 'Karşılaştır & Hesapla', description: 'Seçtiklerinizi yan yana görün, ödeme planını hesaplayın.', nav: true, sections: [S('text', 'Kararınızı burada netleştirin', 'Seçtiklerinizi yan yana koyun, tutarı kendiniz hesaplayın.'), S('tools')] },
    c.booking && { slug: p.slugs.booking, title: p.labels.booking, description: 'Uygun gün ve saati seçin.', nav: true, sections: [S('booking')] },
    { slug: 'hakkimizda', title: 'Hakkımızda', description: p.aboutTitle, nav: true, sections: [S('about'), S('services'), S('manifesto'), S('cta')] },
    c.details && { slug: 'nasil-calisiyoruz', title: 'Nasıl Çalışıyoruz', description: p.stepsTitle, nav: false, sections: [S('text', p.stepsTitle, p.manifesto), S('steps'), S('services'), S('cta')] },
    { slug: 'galeri', title: 'Galeri', description: 'Görsel galeri', nav: pack !== 'premium', sections: [S('text', 'Galeri', 'Yakından bakın.'), S('gallery')] },
    c.details && { slug: 'sss', title: 'Sık Sorulanlar', description: 'Merak edilenler', nav: false, sections: [S('faq'), S('cta')] },
    c.quote && { slug: 'teklif', title: 'Teklif Al', description: 'Talebinizi iletin, size dönelim.', nav: pack === 'kurumsal', sections: [S('quote')] },
    { slug: 'iletisim', title: 'İletişim', description: 'Adres, telefon ve çalışma saatleri', nav: true, sections: [S('contact')] },
  ];
  return pages.filter((x): x is Page => !!x);
}

/** İşletme + paket + tasarım yönü → doğrulanmış site tanımı. Yapay zekâ kullanılmadan da tam çalışan taslak üretir. */
export function composeSite(b: BusinessInput, sector: Sector, pack: PackageKey, opts: { seed?: number; direction?: Direction; maxPages?: number } = {}): SiteSpec {
  const p = PACKS[sector], dir = opts.direction ?? directionFor(sector, pack), seed = opts.seed ?? 0;
  const F = (s: string) => s.replaceAll('{ad}', b.name).replaceAll('{ilce}', b.city);
  const tier = { baslangic: 0, kurumsal: 1, premium: 2 }[pack];
  const points = (x: [string, string][]) => x.map(([title, text]) => ({ title: F(title), text: F(text) }));
  const ids = new Set<string>();
  const spec: SiteSpec = SiteSpec.parse({
    v: 1, sector, pack, seed,
    business: { name: b.name, city: b.city, phone: b.phone ?? '', address: b.address ?? '', mapsUrl: b.maps_url ?? '', instagram: b.instagram ?? '', lat: b.lat ?? null, lng: b.lng ?? null, rating: b.rating ?? null, ratingCount: b.rating_count ?? null },
    design: Design.parse(dir),
    copy: { eyebrow: F(p.eyebrow), heroTitle: F(p.hero[(tier + seed) % p.hero.length]), heroText: F(p.heroText), manifesto: F(p.manifesto), aboutTitle: F(p.aboutTitle), aboutText: F(p.about), catalogTitle: F(p.catalogTitle), catalogText: F(p.catalogText), servicesTitle: F(p.servicesTitle), stepsTitle: F(p.stepsTitle), ctaTitle: F(p.ctaTitle), ctaText: F(p.ctaText), seo: F(`${b.name} — ${p.heroText}`).slice(0, 158) },
    labels: p.labels,
    items: p.items.map(([title, category, summary, price, unit, minutes, attrs, kind]) => {
      let id = slugify(title); while (ids.has(id)) id += '-2'; ids.add(id);
      return { id, title, category, summary, detail: '', price, unit: unit ?? '', minutes: minutes || null, attrs: (attrs ?? []).map(([k, v]) => ({ k, v })), art: kind ?? '', sample: true };
    }),
    services: points(p.services), steps: points(p.steps), faq: points(p.faq),
    gallery: p.gallery.map((k) => ({ image: null, art: k })),
    hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: p.hours[0], close: p.hours[1], closed: p.hours[2].includes(day) })), hoursSample: true,
    booking: { mode: p.mode, slotMinutes: p.slot, capacity: 1, tables: p.mode === 'table' ? [2, 2, 4, 4, 4, 6, 6, 8].map((seats, i) => ({ name: `Masa ${i + 1}`, seats })) : [] },
    pages: pagesFor(sector, pack, dir.recipe),
  });
  return enforcePackage(spec, opts.maxPages);
}

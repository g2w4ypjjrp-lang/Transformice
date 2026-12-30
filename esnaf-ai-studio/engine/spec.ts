import { z } from 'zod';
import { PACKAGE_KEYS, SECTOR_KEYS, type PackageKey } from '../shared/domain.ts';

export const HEROES = ['studyo', 'katman', 'split', 'fullbleed', 'card', 'editorial', 'poster', 'mosaic', 'index', 'arch', 'stage', 'kinetic', 'finder'] as const;
export const NAVS = ['bar', 'center', 'pill', 'side'] as const;
export const CATALOGS = ['cards', 'overlay', 'spec', 'menu', 'rows', 'rail', 'bento', 'accordion'] as const;
export const ABOUTS = ['image', 'columns', 'quote', 'offset'] as const;
export const GALLERIES = ['grid', 'masonry', 'bento', 'rail'] as const;
export const CTAS = ['band', 'split', 'big'] as const;
export const SERVICES = ['cards', 'rows', 'columns', 'ticker'] as const;
export const MOTIFS = ['none', 'grid', 'dots', 'lines', 'arches', 'waves', 'grain', 'cross'] as const;
export const FONT_IDS = ['fraunces', 'playfair', 'instrument', 'cormorant', 'syne', 'unbounded', 'shoulders', 'oswald', 'barlow', 'archivo', 'bricolage', 'space', 'newsreader', 'sora', 'jakarta', 'outfit'] as const;
export const SECTION_TYPES = ['hero', 'manifesto', 'services', 'catalog', 'featured', 'about', 'steps', 'gallery', 'faq', 'rating', 'cta', 'contact', 'quote', 'booking', 'tools', 'marquee', 'text', 'location'] as const;

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const line = (n: number) => z.string().trim().max(n);

export const Palette = z.object({ bg: hex, ink: hex, accent: hex, second: hex, deep: hex });
export const Design = z.object({
  direction: line(80), name: line(80), palette: Palette, fonts: z.enum(FONT_IDS), radius: z.number().int().min(0).max(40),
  hero: z.enum(HEROES), nav: z.enum(NAVS), catalog: z.enum(CATALOGS), services: z.enum(SERVICES), about: z.enum(ABOUTS),
  gallery: z.enum(GALLERIES), cta: z.enum(CTAS), motif: z.enum(MOTIFS),
});
export const Item = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,60}$/), title: line(120), category: line(60), summary: line(400), detail: line(3000).default(''),
  price: z.number().int().min(0).max(2_000_000_000).nullable(), unit: line(40).default(''), minutes: z.number().int().min(5).max(600).nullable().default(null),
  stock: z.number().int().min(0).max(999).default(3),
  attrs: z.array(z.object({ k: line(40), v: line(80) })).max(12).default([]),
  image: z.string().url().startsWith('https://').or(z.string().regex(/^http:\/\/127\.0\.0\.1/)).nullable().default(null), credit: line(200).default(''),
  art: line(30).default(''), status: z.enum(['aktif', 'gizli', 'satildi']).default('aktif'), sample: z.boolean().default(true),
});
export const Point = z.object({ title: line(120), text: line(500) });
export const Section = z.object({ type: z.enum(SECTION_TYPES), title: line(200).default(''), text: line(2500).default(''), limit: z.number().int().min(1).max(60).optional() });
export const Page = z.object({ slug: z.string().regex(/^[a-z0-9-]{0,40}$/), title: line(60), description: line(200).default(''), nav: z.boolean().default(true), sections: z.array(Section).min(1).max(14) });
export const Hours = z.array(z.object({ day: z.number().int().min(0).max(6), open: z.string().regex(/^\d\d:\d\d$/), close: z.string().regex(/^\d\d:\d\d$/), closed: z.boolean() })).length(7);

export const SiteSpec = z.object({
  v: z.literal(1), sector: z.enum(SECTOR_KEYS), pack: z.enum(PACKAGE_KEYS), seed: z.number().int().min(0),
  business: z.object({
    name: line(120), city: line(60), phone: line(30), address: line(300), mapsUrl: line(600), instagram: line(200), email: line(120).default(''),
    lat: z.number().nullable(), lng: z.number().nullable(), rating: z.number().nullable(), ratingCount: z.number().nullable(),
  }),
  design: Design,
  copy: z.object({
    eyebrow: line(80), heroTitle: line(120), heroText: line(400), manifesto: line(500), aboutTitle: line(160), aboutText: line(2500),
    catalogTitle: line(120), catalogText: line(400), servicesTitle: line(120), stepsTitle: line(120), ctaTitle: line(140), ctaText: line(300), seo: line(200),
  }),
  labels: z.object({ catalog: line(40), item: line(40), action: line(40), booking: line(60) }),
  items: z.array(Item).max(60), services: z.array(Point).max(8), steps: z.array(Point).max(6), faq: z.array(Point).max(12),
  gallery: z.array(z.object({ image: Item.shape.image, credit: line(200).default(''), caption: line(120).default(''), art: line(30).default('') })).max(24),
  heroImage: z.object({ image: Item.shape.image, credit: line(200).default('') }).default({ image: null, credit: '' }),
  hours: Hours, hoursSample: z.boolean(),
  booking: z.object({ mode: z.enum(['slot', 'table', 'stay']), slotMinutes: z.number().int().min(15).max(240), capacity: z.number().int().min(1).max(20), tables: z.array(z.object({ name: line(40), seats: z.number().int().min(1).max(30) })).max(24) }),
  pages: z.array(Page).min(1).max(20),
});
export type SiteSpec = z.infer<typeof SiteSpec>;
export type Item = z.infer<typeof Item>;
export type Design = z.infer<typeof Design>;
export type Section = z.infer<typeof Section>;
export type Page = z.infer<typeof Page>;
export type SectionType = (typeof SECTION_TYPES)[number];

/** Paketlerin gerçek yetkileri. Demo, panel ve genel uç noktaların tamamı bu tabloya bakar. */
export const CAPS: Record<PackageKey, {
  maxPages: number; maxItems: number; filters: boolean; details: boolean; panel: boolean; quote: boolean; booking: boolean; tools: boolean;
  motion: 'standart' | 'gelismis' | 'sinematik'; seo: 'temel' | 'gelismis'; heroes: readonly (typeof HEROES)[number][]; catalogs: readonly (typeof CATALOGS)[number][];
  galleries: readonly (typeof GALLERIES)[number][]; navs: readonly (typeof NAVS)[number][]; ctas: readonly (typeof CTAS)[number][]; abouts: readonly (typeof ABOUTS)[number][]; services: readonly (typeof SERVICES)[number][];
}> = {
  baslangic: { maxPages: 5, maxItems: 12, filters: false, details: false, panel: false, quote: false, booking: false, tools: false, motion: 'standart', seo: 'temel',
    heroes: ['studyo', 'fullbleed', 'split', 'card'], catalogs: ['cards', 'menu', 'rows'], galleries: ['grid'], navs: ['bar'], ctas: ['band'], abouts: ['image', 'columns'], services: ['cards', 'columns'] },
  kurumsal: { maxPages: 10, maxItems: 30, filters: true, details: true, panel: true, quote: true, booking: false, tools: false, motion: 'gelismis', seo: 'gelismis',
    heroes: ['katman', 'studyo', 'editorial', 'poster', 'mosaic', 'index', 'split', 'fullbleed'], catalogs: ['cards', 'overlay', 'spec', 'menu', 'rows', 'rail'], galleries: ['masonry', 'grid', 'bento'], navs: ['bar', 'center'], ctas: ['band', 'split'], abouts: ABOUTS, services: ['cards', 'rows', 'columns'] },
  premium: { maxPages: 14, maxItems: 60, filters: true, details: true, panel: true, quote: true, booking: true, tools: true, motion: 'sinematik', seo: 'gelismis',
    heroes: ['studyo', 'katman', 'arch', 'stage', 'kinetic', 'finder', 'editorial', 'poster', 'index'], catalogs: CATALOGS, galleries: GALLERIES, navs: NAVS, ctas: ['split', 'big'], abouts: ABOUTS, services: SERVICES },
};

const SECTION_CAP: Partial<Record<SectionType, 'quote' | 'booking' | 'tools'>> = { quote: 'quote', booking: 'booking', tools: 'tools' };

/** Paket sınırlarını uygular: yetkisiz bölüm, fazla sayfa ve üst pakete ait düzenler çıkarılır. */
export function enforcePackage(input: SiteSpec, maxPages?: number): SiteSpec {
  const c = CAPS[input.pack];
  const pick = <T,>(v: T, ok: readonly T[]) => (ok.includes(v) ? v : ok[0]);
  const pages = input.pages
    .map((p) => ({ ...p, sections: p.sections.filter((s) => { const need = SECTION_CAP[s.type]; return !need || c[need]; }) }))
    .filter((p) => p.sections.length > 0);
  const seen = new Set<string>();
  const unique = pages.filter((p) => !seen.has(p.slug) && seen.add(p.slug));
  if (!seen.has('')) throw new Error('Sitede ana sayfa bulunmalı.');
  unique.sort((a, b) => Number(b.slug === '') - Number(a.slug === ''));
  const d = input.design;
  return {
    ...input, pages: unique.slice(0, Math.min(maxPages ?? c.maxPages, 20)), items: input.items.slice(0, c.maxItems),
    design: { ...d, hero: pick(d.hero, c.heroes), nav: pick(d.nav, c.navs), catalog: pick(d.catalog, c.catalogs), gallery: pick(d.gallery, c.galleries), cta: pick(d.cta, c.ctas), about: pick(d.about, c.abouts), services: pick(d.services, c.services) },
  };
}
export const parseSpec = (raw: unknown, maxPages?: number) => enforcePackage(SiteSpec.parse(raw), maxPages);

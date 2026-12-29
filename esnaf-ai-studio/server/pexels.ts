// Kütüphanede hazır fotoğrafı olmayan alanlar için Pexels'ten gerçek fotoğraf seçer (ücretsiz ticari kullanım, kaynak gösterilir).
import library from '../engine/photos.json' with { type: 'json' };
import type { SiteSpec } from '../engine/spec.ts';
import { SECTORS } from '../shared/domain.ts';
import { Problem } from './env.ts';
export type Stock = { image: string; thumb: string; credit: string; alt: string };
const EN: Record<string, string> = { restoran: 'turkish restaurant food', kafe: 'coffee shop', berber: 'barber shop', kuafor: 'hair salon', guzellik: 'beauty spa treatment', oto_galeri: 'car showroom', oto_servis: 'car mechanic workshop', emlak: 'modern apartment interior', dis_klinigi: 'dental clinic', spor_salonu: 'gym training', mobilya: 'furniture living room', insaat: 'construction building', otel: 'hotel room', fabrika: 'factory production', magaza: 'boutique store', diger: 'small business shop' };
export async function searchPhotos(key: string, q: string, n = 24): Promise<Stock[]> {
  let r: Response; try { r = await fetch(`https://api.pexels.com/v1/search?${new URLSearchParams({ query: q || 'shop', per_page: String(n), orientation: 'landscape' })}`, { headers: { Authorization: key }, signal: AbortSignal.timeout(15000) }); } catch { throw new Problem('Pexels servisine ulaşılamadı.', 502); }
  if (r.status === 401 || r.status === 403) throw new Problem('Pexels anahtarı geçersiz. API Ayarları sayfasından kontrol edin.', 424); if (r.status === 429) throw new Problem('Pexels kullanım sınırı doldu. Daha sonra tekrar deneyin.', 429); if (!r.ok) throw new Problem('Pexels hata döndürdü.', 502);
  const j = (await r.json()) as { photos: { photographer: string; url: string; alt: string; src: { original: string; medium: string } }[] };
  return j.photos.map((p) => ({ image: `${p.src.original}?auto=compress&cs=tinysrgb&w=1600`, thumb: p.src.medium, credit: `${p.photographer} / Pexels`.slice(0, 200), alt: p.alt }));
}
export async function fillPhotos(key: string, spec: SiteSpec): Promise<SiteSpec> {
  const has = (kind: string) => !!(library as unknown as Record<string, Record<string, unknown[]>>)[spec.sector]?.[kind]?.length, base = EN[spec.sector] ?? SECTORS[spec.sector].query;
  const items = spec.items.filter((i) => !i.image && !has(i.art)), gallery = spec.gallery.filter((g) => !g.image && !has(g.art)); if (!items.length && !gallery.length) return spec;
  const l = await searchPhotos(key, base, 60); if (!l.length) return spec; let n = spec.seed * 7; const next = () => l[n++ % l.length];
  const hero = spec.heroImage.image || has('hero') ? null : next(), pics = new Map(items.map((i) => [i.id, next()])), gp = new Map(gallery.map((g) => [g, next()])), put = (s: Stock) => ({ image: s.image, credit: s.credit });
  return { ...spec, heroImage: hero ? put(hero) : spec.heroImage, items: spec.items.map((i) => (pics.has(i.id) ? { ...i, ...put(pics.get(i.id)!) } : i)), gallery: spec.gallery.map((g) => (gp.has(g) ? { ...g, ...put(gp.get(g)!) } : g)) };
}

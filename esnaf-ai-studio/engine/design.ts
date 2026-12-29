import type { PackageKey, Sector } from '../shared/domain.ts';
import type { Design, FONT_IDS } from './spec.ts';

type FontId = (typeof FONT_IDS)[number];
type Face = { pkg: string; family: string; file: string; italic?: string; weight: string };
const V = '@fontsource-variable/', S = '@fontsource/';
/** Yazı tipleri sunucudan (self-host) verilir: üçüncü taraf isteği yok, Türkçe karakterler latin-ext ile tam. */
export const FACES: Record<string, Face> = {
  fraunces: { pkg: V + 'fraunces', family: 'Fraunces', file: 'fraunces-%s-opsz-normal', italic: 'fraunces-%s-opsz-italic', weight: '100 900' },
  playfair: { pkg: V + 'playfair-display', family: 'Playfair Display', file: 'playfair-display-%s-wght-normal', italic: 'playfair-display-%s-wght-italic', weight: '400 900' },
  instrument: { pkg: S + 'instrument-serif', family: 'Instrument Serif', file: 'instrument-serif-%s-400-normal', italic: 'instrument-serif-%s-400-italic', weight: '400' },
  cormorant: { pkg: V + 'cormorant', family: 'Cormorant', file: 'cormorant-%s-wght-normal', italic: 'cormorant-%s-wght-italic', weight: '300 700' },
  syne: { pkg: V + 'syne', family: 'Syne', file: 'syne-%s-wght-normal', weight: '400 800' },
  unbounded: { pkg: V + 'unbounded', family: 'Unbounded', file: 'unbounded-%s-wght-normal', weight: '200 900' },
  shoulders: { pkg: V + 'big-shoulders', family: 'Big Shoulders', file: 'big-shoulders-%s-wght-normal', weight: '100 900' },
  oswald: { pkg: V + 'oswald', family: 'Oswald', file: 'oswald-%s-wght-normal', weight: '200 700' },
  barlow: { pkg: S + 'barlow-condensed', family: 'Barlow Condensed', file: 'barlow-condensed-%s-600-normal', weight: '600' },
  archivo: { pkg: V + 'archivo', family: 'Archivo', file: 'archivo-%s-standard-normal', weight: '100 900' },
  bricolage: { pkg: V + 'bricolage-grotesque', family: 'Bricolage Grotesque', file: 'bricolage-grotesque-%s-opsz-normal', weight: '200 800' },
  space: { pkg: V + 'space-grotesk', family: 'Space Grotesk', file: 'space-grotesk-%s-wght-normal', weight: '300 700' },
  newsreader: { pkg: V + 'newsreader', family: 'Newsreader', file: 'newsreader-%s-opsz-normal', italic: 'newsreader-%s-opsz-italic', weight: '200 800' },
  sora: { pkg: V + 'sora', family: 'Sora', file: 'sora-%s-wght-normal', weight: '100 800' },
  jakarta: { pkg: V + 'plus-jakarta-sans', family: 'Plus Jakarta Sans', file: 'plus-jakarta-sans-%s-wght-normal', weight: '200 800' },
  outfit: { pkg: V + 'outfit', family: 'Outfit', file: 'outfit-%s-wght-normal', weight: '100 900' },
  figtree: { pkg: V + 'figtree', family: 'Figtree', file: 'figtree-%s-wght-normal', weight: '300 900' },
  manrope: { pkg: V + 'manrope', family: 'Manrope', file: 'manrope-%s-wght-normal', weight: '200 800' },
  dmsans: { pkg: V + 'dm-sans', family: 'DM Sans', file: 'dm-sans-%s-opsz-normal', weight: '100 1000' },
  familjen: { pkg: V + 'familjen-grotesk', family: 'Familjen Grotesk', file: 'familjen-grotesk-%s-wght-normal', weight: '400 700' },
};
/** Başlık yazı tipi → gövde eşleşmesi ve başlık ayarları (ağırlık, sıkılık, satır, ölçek, büyük harf). */
export const FONTS: Record<FontId, { label: string; body: string; w: number; ls: string; lh: number; scale: number; upper?: boolean; italicAccent?: boolean }> = {
  fraunces: { label: 'Fraunces — sıcak, karakterli serif', body: 'figtree', w: 420, ls: '-.03em', lh: 1.02, scale: 1, italicAccent: true },
  playfair: { label: 'Playfair — klasik, zarif', body: 'dmsans', w: 480, ls: '-.02em', lh: 1.06, scale: 0.95, italicAccent: true },
  instrument: { label: 'Instrument Serif — editoryal', body: 'manrope', w: 400, ls: '-.02em', lh: 1, scale: 1.12, italicAccent: true },
  cormorant: { label: 'Cormorant — ince, lüks', body: 'outfit', w: 400, ls: '-.02em', lh: 0.98, scale: 1.18, italicAccent: true },
  syne: { label: 'Syne — sanatsal, geniş', body: 'manrope', w: 700, ls: '-.035em', lh: 1.02, scale: 0.9 },
  unbounded: { label: 'Unbounded — cesur, yuvarlak', body: 'figtree', w: 600, ls: '-.045em', lh: 1.08, scale: 0.72 },
  shoulders: { label: 'Big Shoulders — endüstriyel afiş', body: 'dmsans', w: 800, ls: '-.01em', lh: 1.02, scale: 1.28, upper: true },
  oswald: { label: 'Oswald — sıkı, güçlü', body: 'figtree', w: 600, ls: '-.015em', lh: 1.14, scale: 1, upper: true },
  barlow: { label: 'Barlow Condensed — teknik', body: 'dmsans', w: 600, ls: '-.01em', lh: 1.04, scale: 1.18, upper: true },
  archivo: { label: 'Archivo — geniş, modern', body: 'archivo', w: 720, ls: '-.04em', lh: 0.98, scale: 0.92 },
  bricolage: { label: 'Bricolage — samimi, çağdaş', body: 'figtree', w: 680, ls: '-.04em', lh: 0.98, scale: 1 },
  space: { label: 'Space Grotesk — mühendis', body: 'dmsans', w: 500, ls: '-.045em', lh: 1.02, scale: 0.94 },
  newsreader: { label: 'Newsreader — güven veren serif', body: 'familjen', w: 400, ls: '-.03em', lh: 1.04, scale: 1, italicAccent: true },
  sora: { label: 'Sora — temiz, klinik', body: 'dmsans', w: 560, ls: '-.045em', lh: 1.08, scale: 0.86 },
  jakarta: { label: 'Plus Jakarta — dost canlısı', body: 'jakarta', w: 700, ls: '-.04em', lh: 1.05, scale: 0.9 },
  outfit: { label: 'Outfit — yalın geometrik', body: 'outfit', w: 500, ls: '-.035em', lh: 1.03, scale: 0.96 },
};

export type Direction = Design & { sector: Sector; tier: PackageKey; about_tr: string; recipe: string };
// sektör, paket, ad, açıklama, [zemin, mürekkep, vurgu, ikinci, derin], yazı, köşe, hero, menü, liste, hizmet, hakkında, galeri, cta, doku, ana sayfa sırası
type Row = [Sector, PackageKey, string, string, [string, string, string, string, string], FontId, number, Design['hero'], Design['nav'], Design['catalog'], Design['services'], Design['about'], Design['gallery'], Design['cta'], Design['motif'], string];
const B: PackageKey = 'baslangic', K: PackageKey = 'kurumsal', P: PackageKey = 'premium';
const R: Row[] = [
  ['restoran', B, 'Ocakbaşı', 'Köz tonları, sıcak serif ve sade menü listesi', ['#fbf6ee', '#2a1a12', '#b5391c', '#e2a33d', '#2a1610'], 'fraunces', 4, 'fullbleed', 'bar', 'menu', 'columns', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['restoran', K, 'Mahalle Sofrası', 'Zeytin yeşili editoryal düzen, geniş yemek galerisi', ['#f3f0e4', '#1f2a1c', '#4b6b2f', '#d9622b', '#202d1d'], 'instrument', 0, 'editorial', 'center', 'menu', 'rows', 'offset', 'masonry', 'split', 'lines', 'manifesto featured catalog about gallery cta'],
  ['restoran', P, 'Gece Servisi', 'Koyu salon atmosferi, sahne geçişi ve masa planından rezervasyon', ['#12100e', '#f4ead9', '#e0a458', '#8c2f1b', '#0a0908'], 'cormorant', 2, 'stage', 'center', 'accordion', 'columns', 'quote', 'rail', 'big', 'grain', 'manifesto catalog booking gallery about cta'],
  ['kafe', B, 'Sabah Kahvesi', 'Krem ve kakao, yumuşak köşeler', ['#fff8ee', '#38241a', '#a2542b', '#f0b775', '#3b2419'], 'bricolage', 22, 'card', 'bar', 'cards', 'cards', 'image', 'grid', 'band', 'dots', 'catalog about services cta'],
  ['kafe', K, 'Üçüncü Dalga', 'Afiş tipografisi ve kavurma etiketi estetiği', ['#efe9df', '#15233a', '#e4572e', '#8fb8c9', '#15233a'], 'archivo', 0, 'poster', 'bar', 'rows', 'columns', 'columns', 'bento', 'split', 'lines', 'marquee catalog manifesto gallery about cta'],
  ['kafe', P, 'Bahçe Kat', 'Kemerli çerçeveler, bitki tonları ve masa rezervasyonu', ['#f6f3e8', '#24352b', '#2f6b4f', '#eebf6b', '#1d2c24'], 'fraunces', 28, 'arch', 'pill', 'bento', 'rows', 'offset', 'masonry', 'big', 'arches', 'manifesto catalog gallery booking about cta'],
  ['berber', B, 'Usta İşi', 'Klasik berber kırmızısı ve lacivert, net fiyat listesi', ['#f7f3ec', '#141c2b', '#b3202a', '#2c4a7c', '#121927'], 'oswald', 0, 'split', 'bar', 'menu', 'columns', 'image', 'grid', 'band', 'lines', 'catalog services about cta'],
  ['berber', K, 'Siyah Koltuk', 'Kömür zemin, bakır vurgular, afiş ölçeğinde başlık', ['#161514', '#f3ede4', '#d08a4e', '#8a8175', '#0c0b0b'], 'shoulders', 0, 'poster', 'bar', 'rows', 'rows', 'quote', 'bento', 'split', 'grain', 'marquee catalog about gallery steps cta'],
  ['berber', P, 'Makas Kulübü', 'Hareketli dev tipografi ve koltuk bazlı randevu', ['#ece7db', '#10201b', '#0f5a43', '#d8a23a', '#0b1713'], 'barlow', 6, 'kinetic', 'pill', 'accordion', 'ticker', 'offset', 'rail', 'big', 'cross', 'catalog manifesto booking gallery about cta'],
  ['kuafor', B, 'Işıltı', 'Gül kurusu ve ferah beyaz alan', ['#fdf7f5', '#3a2327', '#b4496a', '#f0c4b4', '#3d2229'], 'playfair', 14, 'split', 'bar', 'menu', 'cards', 'image', 'grid', 'band', 'waves', 'services catalog about cta'],
  ['kuafor', K, 'Renk Atölyesi', 'Cesur mor ve mercan, sanat galerisi düzeni', ['#f7f2fb', '#24123d', '#6b2fb3', '#ff7e5f', '#24123d'], 'syne', 10, 'mosaic', 'center', 'overlay', 'columns', 'columns', 'masonry', 'split', 'none', 'manifesto catalog gallery steps about cta'],
  ['kuafor', P, 'Stüdyo Akış', 'Saç telinden ilham alan akışkan görseller, online randevu', ['#f4eee6', '#1e1a17', '#9a5b34', '#d9c2a5', '#1c1714'], 'cormorant', 0, 'stage', 'center', 'accordion', 'rows', 'quote', 'rail', 'big', 'waves', 'manifesto catalog booking gallery about cta'],
  ['guzellik', B, 'Pudra', 'Pudra pembesi, yumuşak formlar', ['#fff6f4', '#40262a', '#c25b6d', '#f3cfc4', '#472830'], 'outfit', 24, 'card', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'waves', 'services catalog about cta'],
  ['guzellik', K, 'Botanik', 'Adaçayı yeşili ve ince serif, sakin spa dili', ['#f1f3ec', '#27332a', '#5b7a5e', '#dfb9a0', '#25312a'], 'cormorant', 40, 'mosaic', 'center', 'overlay', 'rows', 'offset', 'masonry', 'split', 'none', 'manifesto catalog steps gallery about cta'],
  ['guzellik', P, 'Ritüel', 'Kemerler, bordo gece tonu ve uygulama bazlı randevu', ['#faf3ec', '#3a1420', '#7c1f3a', '#dba96d', '#2b0e18'], 'instrument', 30, 'arch', 'pill', 'accordion', 'columns', 'quote', 'bento', 'big', 'arches', 'manifesto catalog booking about gallery cta'],
  ['oto_galeri', B, 'Stüdyo', 'Sıcak ışıklı tek sahne, zarif serif, sade araç kartları', ['#110c09', '#f5ece2', '#e39a5c', '#8d7565', '#090605'], 'newsreader', 3, 'studyo', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['oto_galeri', K, 'Sergi Salonu', 'Araca göre renk değiştiren sahne, teknik künye düzeni', ['#0c0f13', '#eef2f5', '#ff6a3d', '#7d8b98', '#07090c'], 'sora', 2, 'studyo', 'center', 'spec', 'rows', 'offset', 'bento', 'split', 'none', 'featured catalog services steps about cta'],
  ['oto_galeri', P, 'Gece Çekimi', 'Kaydırmayla ilerleyen sinematik araç tanıtımı, karşılaştırma ve kredi aracı', ['#080808', '#f3efe8', '#e8c79a', '#8f857a', '#040404'], 'instrument', 0, 'studyo', 'pill', 'spec', 'columns', 'quote', 'rail', 'big', 'none', 'manifesto catalog tools booking services cta'],
  ['oto_servis', B, 'Atölye', 'İş güvenliği sarısı ve koyu gri, hızlı iletişim', ['#f6f5f1', '#1c1d1f', '#8a6100', '#f5b800', '#1a1b1d'], 'oswald', 2, 'fullbleed', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'lines', 'services catalog steps cta'],
  ['oto_servis', K, 'Teknik Föy', 'Teknik çizim ızgarası ve mavi baskı estetiği', ['#eef3f7', '#0d2538', '#0a6ebd', '#ff8a1f', '#0b2031'], 'space', 4, 'index', 'bar', 'rows', 'rows', 'columns', 'bento', 'split', 'grid', 'catalog steps services about faq cta'],
  ['oto_servis', P, 'Pit Stop', 'Yarış temposu, dev tipografi ve servis randevusu', ['#131313', '#f5f2ea', '#ff4b1f', '#c8c2b4', '#0a0a0a'], 'shoulders', 0, 'kinetic', 'bar', 'accordion', 'ticker', 'offset', 'rail', 'big', 'lines', 'catalog steps booking tools about cta'],
  ['emlak', B, 'Anahtar', 'Lacivert güven, sıcak bej, sade ilan kartları', ['#faf8f4', '#13233a', '#1d4e89', '#d9b382', '#12213a'], 'jakarta', 10, 'card', 'bar', 'cards', 'cards', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['emlak', K, 'Şehir Planı', 'Harita çizgileri, tuğla vurgusu ve filtrelenebilir portföy', ['#f2eee7', '#23201c', '#a8432a', '#6f8c84', '#221f1b'], 'newsreader', 0, 'index', 'center', 'spec', 'rows', 'offset', 'bento', 'split', 'grid', 'featured catalog services steps about cta'],
  ['emlak', P, 'Portföy', 'Mimarlık dergisi dili, arama hero’su, karşılaştırma ve kredi aracı', ['#f7f7f3', '#12201c', '#0c5b4c', '#cda250', '#0d1c18'], 'instrument', 6, 'finder', 'center', 'overlay', 'columns', 'quote', 'rail', 'big', 'lines', 'catalog manifesto featured tools booking cta'],
  ['dis_klinigi', B, 'Ferah', 'Nane ve beyaz, sakinleştirici klinik dil', ['#f4fbfa', '#12302f', '#0c7a74', '#a8dcd4', '#0f2c2b'], 'jakarta', 18, 'split', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'services catalog about cta'],
  ['dis_klinigi', K, 'Berrak', 'Mavi katmanlar, soru-cevap odaklı hasta bilgilendirmesi', ['#f3f6fd', '#12214a', '#2b55d4', '#f5b8a0', '#101d42'], 'sora', 20, 'mosaic', 'bar', 'overlay', 'columns', 'columns', 'bento', 'split', 'dots', 'services catalog steps faq about cta'],
  ['dis_klinigi', P, 'Doğal Gülüş', 'Butik klinik estetiği, sıcak nötrler ve online randevu', ['#f8f4ee', '#22302f', '#2e6666', '#e9a583', '#1c2928'], 'newsreader', 32, 'arch', 'pill', 'accordion', 'rows', 'quote', 'masonry', 'big', 'arches', 'manifesto catalog booking steps faq cta'],
  ['spor_salonu', B, 'Antrenman', 'Yüksek kontrast, enerji kırmızısı', ['#f5f5f3', '#141414', '#d3221b', '#2b2b2b', '#131313'], 'oswald', 0, 'fullbleed', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'lines', 'services catalog about cta'],
  ['spor_salonu', K, 'Demir', 'Siyah zemin, asit sarısı, blok afiş düzeni', ['#111210', '#f3f5e9', '#d9f03c', '#6b7061', '#080907'], 'shoulders', 0, 'poster', 'bar', 'rows', 'rows', 'offset', 'bento', 'split', 'grid', 'marquee services catalog steps gallery cta'],
  ['spor_salonu', P, 'Nabız', 'Elektrik mavisi, hareketli tipografi ve ders rezervasyonu', ['#eef0f6', '#0d1030', '#2a2fe0', '#ff5c49', '#0a0c26'], 'unbounded', 18, 'kinetic', 'pill', 'bento', 'ticker', 'quote', 'rail', 'big', 'cross', 'catalog services booking tools gallery cta'],
  ['mobilya', B, 'Oturma Odası', 'Keten ve ceviz tonları, sakin katalog', ['#f8f4ec', '#33291f', '#8a5a2f', '#c9b79c', '#2f261d'], 'outfit', 6, 'split', 'bar', 'cards', 'cards', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['mobilya', K, 'Atölye Kataloğu', 'Kuzey esintili düzen, hardal ve petrol', ['#f1eee6', '#17303a', '#1d5c6b', '#dfa02f', '#142a33'], 'bricolage', 4, 'mosaic', 'center', 'rail', 'rows', 'offset', 'bento', 'split', 'none', 'featured catalog manifesto steps gallery cta'],
  ['mobilya', P, 'Tasarım Evi', 'Dergi ölçeğinde görseller ve proje sepeti ile teklif', ['#ebe5da', '#1f1a16', '#a63d1f', '#54685c', '#1b1613'], 'fraunces', 0, 'stage', 'center', 'overlay', 'columns', 'quote', 'rail', 'big', 'none', 'manifesto catalog featured tools booking cta'],
  ['insaat', B, 'Temel', 'Beton grisi ve güven mavisi, proje vitrini', ['#f3f3f1', '#1b2430', '#1f5fa8', '#e0932f', '#17202b'], 'archivo', 2, 'fullbleed', 'bar', 'cards', 'columns', 'columns', 'grid', 'band', 'grid', 'services catalog about cta'],
  ['insaat', K, 'Şantiye', 'İkaz turuncusu, teknik ızgara ve süreç anlatımı', ['#edebe4', '#1d1d1b', '#c94a0c', '#8d8f86', '#1a1a18'], 'shoulders', 0, 'index', 'bar', 'overlay', 'rows', 'offset', 'bento', 'split', 'grid', 'manifesto catalog services steps gallery cta'],
  ['insaat', P, 'Yapı Portfolyosu', 'Mimari portfolyo dili, sahne hero ve teklif aracı', ['#e9e8e3', '#14201d', '#1f5f4a', '#c9a15a', '#101a18'], 'syne', 0, 'stage', 'side', 'overlay', 'columns', 'quote', 'rail', 'big', 'lines', 'manifesto catalog featured steps tools cta'],
  ['otel', B, 'Konaklama', 'Kum ve deniz mavisi, oda kartları', ['#fbf7f0', '#1b3038', '#1f6b80', '#e4b678', '#182b33'], 'playfair', 8, 'card', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'waves', 'catalog services about cta'],
  ['otel', K, 'Şehir Oteli', 'Gece mavisi ve pirinç, editoryal oda sunumu', ['#f4f1ea', '#171d33', '#3a4a8c', '#c79a4b', '#141a2e'], 'cormorant', 0, 'editorial', 'center', 'overlay', 'rows', 'offset', 'masonry', 'split', 'lines', 'manifesto catalog services gallery about cta'],
  ['otel', P, 'Misafir', 'Tarih seçicili hero, butik otel deneyimi ve oda rezervasyonu', ['#f5efe6', '#2b2119', '#8a4a24', '#5f7a6c', '#261c15'], 'instrument', 16, 'finder', 'center', 'rail', 'columns', 'quote', 'bento', 'big', 'arches', 'manifesto catalog booking gallery services cta'],
  ['fabrika', B, 'Üretim', 'Çelik mavisi, düz ve okunaklı', ['#f2f5f7', '#14222e', '#17578a', '#8fa6b5', '#121e29'], 'archivo', 2, 'split', 'bar', 'cards', 'cards', 'columns', 'grid', 'band', 'grid', 'services catalog steps cta'],
  ['fabrika', K, 'Hat 01', 'Endüstriyel numaralama, teknik tablolar', ['#e9ebe8', '#16201b', '#0f7048', '#f0a722', '#131c18'], 'space', 0, 'index', 'bar', 'spec', 'rows', 'columns', 'bento', 'split', 'grid', 'services catalog steps about faq cta'],
  ['fabrika', P, 'Endüstri', 'Koyu kontrol odası estetiği, çok kalemli teklif aracı', ['#0f1417', '#e8eef0', '#ff7a2f', '#5f7f8c', '#090d0f'], 'barlow', 4, 'kinetic', 'side', 'spec', 'columns', 'offset', 'rail', 'big', 'grid', 'manifesto catalog services tools steps cta'],
  ['magaza', B, 'Vitrin', 'Canlı mercan ve temiz ürün kartları', ['#fffaf5', '#2a1f2d', '#c93a4b', '#ffc06a', '#291d2c'], 'jakarta', 16, 'card', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'dots', 'catalog services about cta'],
  ['magaza', K, 'Sezon', 'Moda dergisi oranları, geniş tipografi', ['#f4f2ef', '#111111', '#3c3cd6', '#e9c9b8', '#111111'], 'syne', 0, 'editorial', 'center', 'rail', 'rows', 'columns', 'masonry', 'split', 'none', 'marquee catalog featured manifesto gallery cta'],
  ['magaza', P, 'Koleksiyon', 'Cesur renk blokları, favori listesi ile WhatsApp siparişi', ['#fdf3e3', '#1d1836', '#5a2be0', '#ff8552', '#1a1530'], 'unbounded', 26, 'kinetic', 'pill', 'bento', 'ticker', 'quote', 'rail', 'big', 'cross', 'catalog featured tools gallery services cta'],
  ['diger', B, 'Yerel', 'Sıcak, dengeli ve her işe uyumlu', ['#faf7f1', '#22282b', '#1e6a5a', '#eaa95c', '#1e2528'], 'bricolage', 12, 'split', 'bar', 'cards', 'cards', 'image', 'grid', 'band', 'dots', 'services catalog about cta'],
  ['diger', K, 'Atölye', 'Numaralı hizmet dizini ve editoryal ritim', ['#f1efe9', '#20222e', '#4a3fb0', '#e58a4b', '#1c1e29'], 'newsreader', 2, 'index', 'center', 'rows', 'columns', 'offset', 'bento', 'split', 'lines', 'manifesto catalog services steps about cta'],
  ['diger', P, 'İmza', 'Sahne geçişi, büyük tipografi ve online randevu', ['#f0ece2', '#16211f', '#c2441c', '#2f6f68', '#121b19'], 'fraunces', 8, 'stage', 'pill', 'accordion', 'columns', 'quote', 'rail', 'big', 'grain', 'manifesto catalog booking services gallery cta'],
];
export const DIRECTIONS: Direction[] = R.map(([sector, tier, name, about_tr, [bg, ink, accent, second, deep], fonts, radius, hero, nav, catalog, services, about, gallery, cta, motif, recipe]) => ({
  sector, tier, name, about_tr, recipe, direction: `${sector}-${tier}`, palette: { bg, ink, accent, second, deep }, fonts, radius, hero, nav, catalog, services, about, gallery, cta, motif,
}));
export const directionFor = (s: Sector, t: PackageKey) => DIRECTIONS.find((d) => d.sector === s && d.tier === t)!;

// ── Renk yardımcıları: her palette okunabilir kontrast garanti edilir ──
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const toHex = (c: number[]) => '#' + c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
export const lum = (h: string) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const isDark = (h: string) => lum(h) < 0.18;
/** Rengi, verilen zeminde istenen kontrasta ulaşana kadar siyaha/beyaza yaklaştırır. */
export function readable(c: string, on: string, min = 4.5) {
  const target = isDark(on) ? '#ffffff' : '#000000';
  for (let t = 0; t <= 1; t += 0.05) { const m = mix(c, target, t); if (contrast(m, on) >= min) return m; }
  return target;
}
export const inkOn = (c: string) => (contrast('#ffffff', c) >= 4.5 ? '#ffffff' : contrast('#101010', c) >= contrast('#ffffff', c) ? '#101010' : '#ffffff');

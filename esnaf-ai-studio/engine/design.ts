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
  ['restoran', B, 'Ocakbaşı', 'Köz karası zemin, ateş turuncusu ışık ve fotoğraflı menü', ['#140b07', '#f8ebdd', '#f0702a', '#c9973f', '#0b0503'], 'fraunces', 0, 'fullbleed', 'bar', 'menu', 'columns', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['restoran', K, 'Mahalle Sofrası', 'Dev başlığın önünde duran tabak, şarap ve kiremit tonları', ['#1b0a0a', '#fbeee4', '#ff7a3d', '#c8553d', '#100505'], 'instrument', 0, 'katman', 'center', 'overlay', 'rows', 'offset', 'masonry', 'split', 'lines', 'manifesto featured catalog about gallery cta'],
  ['restoran', P, 'Gece Servisi', 'Gece salonu, pirinç ışık, sahne geçişi ve masa rezervasyonu', ['#0d0b09', '#f4ead9', '#e0a458', '#8c2f1b', '#070605'], 'cormorant', 2, 'stage', 'center', 'accordion', 'columns', 'quote', 'rail', 'big', 'grain', 'manifesto catalog booking gallery about cta'],
  ['kafe', B, 'Karamel Işık', 'Karamel ışık altında tek fincan, sade ve sıcak', ['#1a0f09', '#faeee0', '#f0a15a', '#b4632a', '#100805'], 'bricolage', 18, 'studyo', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'catalog about services cta'],
  ['kafe', K, 'Üçüncü Dalga', 'Afiş başlığın önünde buzlu kahve, turuncu sahne', ['#0f1820', '#f3efe6', '#ff8a3c', '#6fa3b8', '#080e13'], 'archivo', 0, 'katman', 'bar', 'rows', 'columns', 'columns', 'bento', 'split', 'lines', 'marquee catalog manifesto gallery about cta'],
  ['kafe', P, 'Bahçe Kat', 'Kaydırdıkça değişen lezzet sahneleri, koyu bahçe yeşili', ['#0b1511', '#f2f0e2', '#f2c368', '#3f8f6b', '#060d0a'], 'fraunces', 26, 'studyo', 'pill', 'bento', 'rows', 'offset', 'masonry', 'big', 'none', 'manifesto catalog gallery booking about cta'],
  ['berber', B, 'Usta İşi', 'Tuğla duvar, ampul ışığı ve fotoğraflı fiyat listesi', ['#12100f', '#f6eee3', '#e8563f', '#a8763e', '#0a0808'], 'oswald', 0, 'fullbleed', 'bar', 'menu', 'columns', 'image', 'grid', 'band', 'lines', 'catalog services about cta'],
  ['berber', K, 'Siyah Koltuk', 'Dev başlığın önünde deri berber koltuğu, bakır ışık', ['#17100b', '#f3ede4', '#e08a45', '#8a8175', '#0c0805'], 'shoulders', 0, 'katman', 'bar', 'rows', 'rows', 'quote', 'bento', 'split', 'grain', 'marquee catalog about gallery steps cta'],
  ['berber', P, 'Makas Kulübü', 'Karanlık koltuk sahnesi, zümrüt vurgu ve koltuk bazlı randevu', ['#0a1411', '#eee9dc', '#d8a84a', '#0f5a43', '#050b09'], 'barlow', 6, 'stage', 'pill', 'accordion', 'ticker', 'offset', 'rail', 'big', 'none', 'catalog manifesto booking gallery about cta'],
  ['kuafor', B, 'Işıltı', 'Koyu salon, gül kurusu ışık ve net fiyatlar', ['#1c0d13', '#fbeaee', '#f08aa5', '#b4496a', '#11070b'], 'playfair', 14, 'fullbleed', 'bar', 'menu', 'columns', 'image', 'grid', 'band', 'none', 'services catalog about cta'],
  ['kuafor', K, 'Siluet', 'Hardal zeminde siluet, afiş ölçeğinde başlık', ['#17100a', '#fdf3df', '#f2b134', '#b86a2c', '#0d0804'], 'syne', 0, 'poster', 'center', 'overlay', 'columns', 'columns', 'masonry', 'split', 'none', 'manifesto catalog gallery steps about cta'],
  ['kuafor', P, 'Stüdyo Akış', 'Sıcak loş ışıkta bakım sahnesi, ince serif ve online randevu', ['#130d0a', '#f4ebe0', '#dcae82', '#9a5b34', '#0a0705'], 'cormorant', 0, 'stage', 'center', 'accordion', 'rows', 'quote', 'rail', 'big', 'none', 'manifesto catalog booking gallery about cta'],
  ['guzellik', B, 'Pembe Işık', 'Pembe ışıkta tek sahne, yumuşak formlar', ['#1f0c18', '#fdeaf2', '#f58fb8', '#a8436f', '#13060e'], 'outfit', 24, 'studyo', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'services catalog about cta'],
  ['guzellik', K, 'Kil', 'Kil kırmızısı ve ince serif, büyük portre', ['#26100c', '#fbeae0', '#f0a27e', '#b4553a', '#180906'], 'cormorant', 0, 'editorial', 'center', 'overlay', 'rows', 'offset', 'masonry', 'split', 'none', 'manifesto catalog steps gallery about cta'],
  ['guzellik', P, 'Ritüel', 'Karanlıkta tek damla yağ: bordo gece, altın yazı ve randevu', ['#150810', '#f7ebe4', '#e3b071', '#7c1f3a', '#0b0408'], 'instrument', 30, 'stage', 'pill', 'accordion', 'columns', 'quote', 'bento', 'big', 'none', 'manifesto catalog booking about gallery cta'],
  ['oto_galeri', B, 'Stüdyo', 'Sıcak ışıklı tek sahne, zarif serif, sade araç kartları', ['#110c09', '#f5ece2', '#e39a5c', '#8d7565', '#090605'], 'newsreader', 3, 'studyo', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['oto_galeri', K, 'Sergi Salonu', 'Araca göre renk değiştiren sahne, teknik künye düzeni', ['#0c0f13', '#eef2f5', '#ff6a3d', '#7d8b98', '#07090c'], 'sora', 2, 'studyo', 'center', 'spec', 'rows', 'offset', 'bento', 'split', 'none', 'featured catalog services steps about cta'],
  ['oto_galeri', P, 'Gece Çekimi', 'Kaydırmayla ilerleyen sinematik araç tanıtımı, karşılaştırma ve kredi aracı', ['#080808', '#f3efe8', '#e8c79a', '#8f857a', '#040404'], 'instrument', 0, 'studyo', 'pill', 'spec', 'columns', 'quote', 'rail', 'big', 'none', 'manifesto catalog tools booking services cta'],
  ['oto_servis', B, 'Atölye', 'Karanlıkta jant ışığı, iş güvenliği sarısı', ['#101112', '#f4f3ee', '#f5b800', '#7c7f84', '#08090a'], 'oswald', 2, 'fullbleed', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'lines', 'services catalog steps cta'],
  ['oto_servis', K, 'Teknik Föy', 'Çelik mavisi, işlemlere göre değişen sahne', ['#0a131b', '#e9f1f7', '#4aa8ff', '#ff8a1f', '#050b10'], 'space', 4, 'studyo', 'bar', 'rows', 'rows', 'columns', 'bento', 'split', 'grid', 'catalog steps services about faq cta'],
  ['oto_servis', P, 'Pit Stop', 'Kıvılcım turuncusu, dev kayan başlık ve servis randevusu', ['#120d0a', '#f5f2ea', '#ff5a26', '#c8a184', '#090605'], 'shoulders', 0, 'kinetic', 'bar', 'accordion', 'ticker', 'offset', 'rail', 'big', 'lines', 'catalog steps booking tools about cta'],
  ['emlak', B, 'Anahtar', 'Alacakaranlıkta ışıkları yanan ev, gece mavisi', ['#0a1322', '#eef2f8', '#f4bd6a', '#4a78b5', '#050b15'], 'jakarta', 8, 'fullbleed', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['emlak', K, 'Portföy Sahnesi', 'Portföyün kendisi sahnede: her ilan tam ekran', ['#12100f', '#f3eee6', '#e8734a', '#6f8c84', '#0a0908'], 'newsreader', 0, 'studyo', 'center', 'spec', 'rows', 'offset', 'bento', 'split', 'grid', 'featured catalog services steps about cta'],
  ['emlak', P, 'Mimar', 'Mimarlık dergisi dili, arama açılışı, karşılaştırma ve kredi aracı', ['#07130f', '#f1f3ea', '#d6b064', '#0c7a63', '#030b08'], 'instrument', 4, 'finder', 'center', 'overlay', 'columns', 'quote', 'rail', 'big', 'lines', 'catalog manifesto featured tools booking cta'],
  ['dis_klinigi', B, 'Gülüş', 'Koyu petrol, tek gülüş, sakin yazı', ['#081a1c', '#e9f6f5', '#5fd6c8', '#2a7d80', '#041012'], 'jakarta', 18, 'fullbleed', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'services catalog about cta'],
  ['dis_klinigi', K, 'Berrak', 'Başlığın önünde implant modeli, derin mavi ışık', ['#08122b', '#eaf0fd', '#6ea2ff', '#f5b8a0', '#040a1b'], 'sora', 18, 'katman', 'bar', 'overlay', 'columns', 'columns', 'bento', 'split', 'none', 'services catalog steps faq about cta'],
  ['dis_klinigi', P, 'Doğal Gülüş', 'Butik klinik: sıcak karanlık, bakır vurgu ve online randevu', ['#16100d', '#f8f0e8', '#f0b08c', '#2e7676', '#0c0806'], 'newsreader', 30, 'stage', 'pill', 'accordion', 'rows', 'quote', 'masonry', 'big', 'none', 'manifesto catalog booking steps faq cta'],
  ['spor_salonu', B, 'Antrenman', 'Islak beton, petrol gölge, enerji kırmızısı', ['#0a1012', '#f2f5f5', '#ff3b30', '#35707a', '#05090a'], 'oswald', 0, 'fullbleed', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'lines', 'services catalog about cta'],
  ['spor_salonu', K, 'Demir', 'Siyah zemin, asit sarısı, blok afiş', ['#0b0c0a', '#f3f5e9', '#d9f03c', '#6b7061', '#050604'], 'shoulders', 0, 'poster', 'bar', 'rows', 'rows', 'offset', 'bento', 'split', 'grid', 'marquee services catalog steps gallery cta'],
  ['spor_salonu', P, 'Nabız', 'Elektrik mavisi, dev kayan yazı ve ders rezervasyonu', ['#090b1f', '#eceffd', '#6f7bff', '#ff5c49', '#040514'], 'unbounded', 18, 'kinetic', 'pill', 'bento', 'ticker', 'quote', 'rail', 'big', 'none', 'catalog services booking tools gallery cta'],
  ['mobilya', B, 'Tek Berjer', 'Hardal ışıkta tek berjer, sakin katalog', ['#17120a', '#f8f0e0', '#e9b949', '#8a6a2f', '#0e0a05'], 'outfit', 4, 'studyo', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['mobilya', K, 'Atölye Kataloğu', 'Dev başlığın önünde deri koltuk, konyak tonları', ['#1a0e08', '#fbeee2', '#f0935a', '#7a9a94', '#0f0704'], 'bricolage', 2, 'katman', 'center', 'spec', 'rows', 'offset', 'bento', 'split', 'none', 'featured catalog manifesto steps gallery cta'],
  ['mobilya', P, 'Tasarım Evi', 'Kaydırdıkça değişen koltuk sahneleri ve proje sepetiyle teklif', ['#0a1512', '#f1efe4', '#d9b98a', '#1f7a63', '#050c0a'], 'fraunces', 0, 'studyo', 'center', 'overlay', 'columns', 'quote', 'rail', 'big', 'none', 'manifesto catalog featured tools booking cta'],
  ['insaat', B, 'Cephe', 'Gece mavisi cephe, net proje vitrini', ['#0a1026', '#eef1f8', '#ff9a3d', '#4b68b0', '#050817'], 'archivo', 2, 'fullbleed', 'bar', 'cards', 'columns', 'columns', 'grid', 'band', 'grid', 'services catalog about cta'],
  ['insaat', K, 'Şantiye', 'Demir yeşili şantiye, ikaz turuncusu', ['#0c1514', '#eef2ee', '#ff7a2a', '#4e8a83', '#060c0b'], 'shoulders', 0, 'poster', 'bar', 'overlay', 'rows', 'offset', 'bento', 'split', 'grid', 'manifesto catalog services steps gallery cta'],
  ['insaat', P, 'Yapı Portfolyosu', 'Siyah beyaz mimari portfolyo, sahne açılışı ve teklif aracı', ['#101113', '#f2f2f0', '#d9c39a', '#7d8288', '#08090a'], 'syne', 0, 'stage', 'side', 'overlay', 'columns', 'quote', 'rail', 'big', 'lines', 'manifesto catalog featured steps tools cta'],
  ['otel', B, 'Konaklama', 'Abajur ışığında oda, bal rengi vurgu', ['#160f0a', '#faf0e3', '#efb668', '#8a5c33', '#0d0805'], 'playfair', 8, 'fullbleed', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['otel', K, 'Şehir Oteli', 'Odalar sırayla sahnede, gece mavisi ve pirinç', ['#0d1226', '#f1eee6', '#dcb167', '#4a5fa8', '#070a18'], 'cormorant', 0, 'studyo', 'center', 'overlay', 'rows', 'offset', 'masonry', 'split', 'lines', 'manifesto catalog services gallery about cta'],
  ['otel', P, 'Gün Batımı', 'Mor gün batımı, tarih seçicili açılış ve oda rezervasyonu', ['#170f1f', '#f7eef5', '#f2b28a', '#7a4f98', '#0d0713'], 'instrument', 14, 'finder', 'center', 'rail', 'columns', 'quote', 'bento', 'big', 'none', 'manifesto catalog booking gallery services cta'],
  ['fabrika', B, 'Üretim', 'Kıvılcım ve çelik, düz ve okunaklı', ['#0c1216', '#edf2f5', '#ff9442', '#5d7f93', '#06090c'], 'archivo', 2, 'fullbleed', 'bar', 'cards', 'columns', 'columns', 'grid', 'band', 'grid', 'services catalog steps cta'],
  ['fabrika', K, 'Hat 01', 'Üretim adımları sahnede, teknik künyeler', ['#0b1411', '#e9f0ec', '#f0b63a', '#2f8a62', '#050c09'], 'space', 0, 'studyo', 'bar', 'spec', 'rows', 'columns', 'bento', 'split', 'grid', 'services catalog steps about faq cta'],
  ['fabrika', P, 'Endüstri', 'Kontrol odası estetiği, dev kayan yazı ve çok kalemli teklif', ['#0b0f12', '#e8eef0', '#ff6a2f', '#5f7f8c', '#050809'], 'barlow', 4, 'kinetic', 'side', 'spec', 'columns', 'offset', 'rail', 'big', 'grid', 'manifesto catalog services tools steps cta'],
  ['magaza', B, 'Tek Ürün', 'Tek ürün, tek ışık: turuncu vitrin', ['#1c0c06', '#fdeee4', '#ff8a50', '#b8451a', '#110603'], 'jakarta', 14, 'studyo', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'catalog services about cta'],
  ['magaza', K, 'Sezon', 'Moda afişi: başlığın önünde kırmızı çanta', ['#1a070b', '#fbecee', '#ff5d6c', '#c99a8a', '#0f0306'], 'syne', 0, 'katman', 'center', 'rail', 'rows', 'columns', 'masonry', 'split', 'none', 'marquee catalog featured manifesto gallery cta'],
  ['magaza', P, 'Koleksiyon', 'Her üründe renk değiştiren vitrin, WhatsApp siparişi', ['#0f0b1f', '#f2eefd', '#a98bff', '#ff8552', '#070512'], 'unbounded', 22, 'studyo', 'pill', 'bento', 'ticker', 'quote', 'rail', 'big', 'none', 'catalog featured tools gallery services cta'],
  ['diger', B, 'Usta Eli', 'Deri takım çantası, bakır ışık, sade düzen', ['#130f0d', '#f6eee6', '#e8925a', '#7c6a5e', '#0a0706'], 'bricolage', 6, 'fullbleed', 'bar', 'cards', 'columns', 'image', 'grid', 'band', 'none', 'services catalog about cta'],
  ['diger', K, 'Atölye', 'Hizmetler sırayla sahnede, derin çivit', ['#0e1024', '#efeffa', '#f0a35e', '#5a58b8', '#070816'], 'newsreader', 2, 'studyo', 'center', 'rows', 'columns', 'offset', 'bento', 'split', 'lines', 'manifesto catalog services steps about cta'],
  ['diger', P, 'İmza', 'Geniş mekân, büyük yazı ve online randevu', ['#0c1413', '#eef2ee', '#f07a4a', '#2f7f76', '#060b0a'], 'fraunces', 6, 'stage', 'pill', 'accordion', 'columns', 'quote', 'rail', 'big', 'grain', 'manifesto catalog booking services gallery cta'],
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

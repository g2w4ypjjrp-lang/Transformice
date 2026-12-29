// Hem sunucu hem arayüz tarafından kullanılan alan sözlüğü.
export const SECTORS = {
  restoran: { label: 'Restoran', plural: 'Restoranlar', google: ['restaurant'], query: 'restoran' },
  kafe: { label: 'Kafe', plural: 'Kafeler', google: ['cafe', 'coffee_shop', 'bakery'], query: 'kafe' },
  berber: { label: 'Berber', plural: 'Berberler', google: ['barber_shop'], query: 'berber' },
  kuafor: { label: 'Kuaför', plural: 'Kuaförler', google: ['hair_salon', 'hair_care'], query: 'kuaför' },
  guzellik: { label: 'Güzellik Merkezi', plural: 'Güzellik merkezleri', google: ['beauty_salon', 'spa', 'nail_salon', 'skin_care_clinic'], query: 'güzellik merkezi' },
  oto_galeri: { label: 'Oto Galeri', plural: 'Oto galeriler', google: ['car_dealer'], query: 'oto galeri' },
  oto_servis: { label: 'Oto Servis', plural: 'Oto servisler', google: ['car_repair', 'car_wash'], query: 'oto servis' },
  emlak: { label: 'Emlakçı', plural: 'Emlakçılar', google: ['real_estate_agency'], query: 'emlak ofisi' },
  dis_klinigi: { label: 'Diş Kliniği', plural: 'Diş klinikleri', google: ['dentist', 'dental_clinic'], query: 'diş kliniği' },
  spor_salonu: { label: 'Spor Salonu', plural: 'Spor salonları', google: ['gym', 'fitness_center'], query: 'spor salonu' },
  mobilya: { label: 'Mobilyacı', plural: 'Mobilyacılar', google: ['furniture_store'], query: 'mobilya mağazası' },
  insaat: { label: 'İnşaat Firması', plural: 'İnşaat firmaları', google: ['general_contractor', 'roofing_contractor'], query: 'inşaat firması' },
  otel: { label: 'Otel', plural: 'Oteller', google: ['hotel', 'lodging'], query: 'otel' },
  fabrika: { label: 'Fabrika', plural: 'Fabrikalar', google: ['manufacturer'], query: 'fabrika üretim' },
  magaza: { label: 'Mağaza', plural: 'Mağazalar', google: ['clothing_store', 'shoe_store', 'jewelry_store', 'electronics_store', 'home_goods_store', 'florist', 'gift_shop', 'store'], query: 'mağaza' },
  diger: { label: 'Yerel İşletme', plural: 'Diğer yerel işletmeler', google: [], query: 'işletme' },
} as const;
export type Sector = keyof typeof SECTORS;
export const SECTOR_KEYS = Object.keys(SECTORS) as [Sector, ...Sector[]];
export const sectorOf = (s: string): Sector => (s in SECTORS ? (s as Sector) : 'diger');

export const PACKAGE_KEYS = ['baslangic', 'kurumsal', 'premium'] as const;
export type PackageKey = (typeof PACKAGE_KEYS)[number];

export const STAGES = [
  ['yeni', 'Yeni bulunan işletme'], ['arastirma', 'Araştırma tamamlandı'], ['demo', 'Demo oluşturuldu'], ['mesaj', 'Mesaj hazırlandı'],
  ['iletisim', 'İletişim kuruldu'], ['donus', 'Müşteri dönüş yaptı'], ['ilgileniyor', 'İlgileniyor'], ['fiyat', 'Fiyat görüşmesi yapılıyor'],
  ['kazanildi', 'Satış kazanıldı'], ['kaybedildi', 'Satış kaybedildi'],
] as const;
export type Stage = (typeof STAGES)[number][0];
export const stageLabel = (s: string) => STAGES.find(([k]) => k === s)?.[1] ?? s;

export const WEBSITE_STATUS: Record<string, { label: string; tone: 'red' | 'amber' | 'green' | 'gray' }> = {
  yok: { label: 'Web sitesi yok', tone: 'red' }, sosyal: { label: 'Yalnızca sosyal medya', tone: 'red' }, erisilemiyor: { label: 'Site açılmıyor', tone: 'red' },
  eski: { label: 'Eski site', tone: 'amber' }, mobil_degil: { label: 'Mobil uyumsuz', tone: 'amber' }, zayif: { label: 'Zayıf site', tone: 'amber' },
  iyi: { label: 'Güncel site', tone: 'green' }, bilinmiyor: { label: 'Kontrol edilmedi', tone: 'gray' },
};
export const PAYMENT_STATUS: Record<string, string> = { bekleniyor: 'Ödeme bekleniyor', kapora: 'Kapora alındı', tamamlandi: 'Ödeme tamamlandı', alinmadi: 'Ödeme alınmadı' };
export const DEMO_STATUS: Record<string, string> = { uretiliyor: 'Üretiliyor', hata: 'Hata', taslak: 'Taslak — kontrol bekliyor', paylasildi: 'Paylaşıma açık', onaylandi: 'Müşteri onayladı', yayinda: 'Yayında' };

/** Müşteri potansiyeli: kullanıcının öncelik sırasını (1–5) ve 0–100 puanı aynı kurallarla hesaplar. */
export function scoreBusiness(b: { website_status: string; rating?: number | null; rating_count?: number | null; phone?: string | null; instagram?: string | null }) {
  const priority = ({ yok: 1, sosyal: 1, erisilemiyor: 1, eski: 2, mobil_degil: 3, zayif: 4 } as Record<string, number>)[b.website_status] ?? 5;
  let s = ({ yok: 55, erisilemiyor: 52, sosyal: 50, eski: 42, mobil_degil: 36, zayif: 26, bilinmiyor: 18, iyi: 6 } as Record<string, number>)[b.website_status] ?? 10;
  if (b.phone) s += isMobilePhone(b.phone) ? 15 : 7;
  s += Math.min(18, Math.round(Math.log10((b.rating_count ?? 0) + 1) * 7));
  if ((b.rating ?? 0) >= 4.2) s += 7; else if ((b.rating ?? 0) >= 3.5) s += 3;
  if (b.instagram) s += 5;
  return { priority, potential_score: Math.min(100, s) };
}

/** Türkiye telefonlarını uluslararası rakam dizisine çevirir (wa.me biçimi). */
export function normalizePhone(p?: string | null): string | null {
  let d = (p ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '90' + d.slice(1);
  if (d.length === 10 && !d.startsWith('90')) d = '90' + d;
  return d.length >= 11 && d.length <= 15 ? d : null;
}
export const isMobilePhone = (p?: string | null) => /^905\d{9}$/.test(normalizePhone(p) ?? '');

export function slugify(s: string) {
  const m: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
  return s.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (c) => m[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '') || 'site';
}
export const tl = (n: number | null | undefined) => (n == null ? '—' : new Intl.NumberFormat('tr-TR').format(n) + ' TL');

/** Paketle uygun satış önerisi (yapay zekâ olmadan da çalışan kural). */
export function suggestPackage(b: { sector: string; rating_count?: number | null }): { key: PackageKey; reason: string } {
  const n = b.rating_count ?? 0;
  if (['oto_galeri', 'emlak', 'otel', 'insaat', 'fabrika'].includes(b.sector))
    return n >= 80 || b.sector === 'otel'
      ? { key: 'premium', reason: 'Sık değişen ilan/oda/ürün listesi ve randevu ihtiyacı yönetim paneli ile rezervasyonu değerli kılıyor.' }
      : { key: 'kurumsal', reason: 'Filtrelenebilir liste ve detay sayfaları bu sektörde satışa doğrudan katkı sağlar.' };
  if (['berber', 'kuafor', 'guzellik', 'dis_klinigi', 'restoran', 'spor_salonu'].includes(b.sector) && n >= 150)
    return { key: 'premium', reason: `${n} Google yorumu yoğun müşteri trafiğine işaret ediyor; online randevu/rezervasyon telefon yükünü azaltır.` };
  if (n >= 40) return { key: 'kurumsal', reason: 'Bilinirliği oluşmuş bir işletme; özgün görsel kimlik ve yönetim paneli karşılık bulur.' };
  return { key: 'baslangic', reason: 'İlk web sitesi için hızlı ve bütçe dostu bir dijital vitrin yeterli.' };
}

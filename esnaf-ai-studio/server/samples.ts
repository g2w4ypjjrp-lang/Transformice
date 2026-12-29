import type { SupabaseClient } from '@supabase/supabase-js';
import { scoreBusiness } from '../shared/domain.ts';
import { Problem } from './env.ts';
// Açıkça "Örnek" adlı, uydurma kayıtlar. Telefonları geçersizdir; mesaj gönderilemez, raporlara varsayılan olarak girmez.
const L: [string, string, string, number, number, string, number?][] = [['Örnek Oto Galeri', 'oto_galeri', 'yok', 4.6, 88, 'yeni'], ['Örnek Kebap Salonu', 'restoran', 'sosyal', 4.4, 312, 'arastirma'], ['Örnek Berber', 'berber', 'yok', 4.8, 164, 'iletisim'], ['Örnek Diş Kliniği', 'dis_klinigi', 'eski', 4.7, 96, 'ilgileniyor'], ['Örnek Kafe', 'kafe', 'mobil_degil', 4.3, 201, 'fiyat'], ['Örnek Mobilya', 'mobilya', 'zayif', 4.1, 54, 'kazanildi', 20000], ['Örnek Emlak Ofisi', 'emlak', 'yok', 4.5, 23, 'yeni'], ['Örnek Spor Salonu', 'spor_salonu', 'iyi', 4.2, 140, 'yeni']];
export async function insertSamples(sb: SupabaseClient) {
  const { count } = await sb.from('businesses').select('id', { count: 'exact', head: true }).eq('is_sample', true).in('name', L.map((x) => x[0])); if (count) throw new Problem('Örnek kayıtlar zaten yüklü.', 409);
  const rows = L.map(([name, sector, website_status, rating, rating_count]) => { const b = { name, sector, website_status, rating, rating_count, phone: '0500 000 00 00' }; return { ...b, ...scoreBusiness(b), source: 'ornek', is_sample: true, address: 'Örnek adres, Çerkezköy / Tekirdağ' }; });
  const { data, error } = await sb.from('businesses').insert(rows).select('id,name'); if (error) throw new Problem('Örnek kayıtlar eklenemedi.', 500);
  for (const [name, , , , , stage, price] of L) { const id = data.find((x) => x.name === name)!.id, r = price ? await sb.from('sales').insert({ business_id: id, package_key: 'kurumsal', agreed_price: price, payment_status: 'kapora', paid_amount: price / 2 }) : stage === 'yeni' ? null : await sb.from('opportunities').update({ stage }).eq('business_id', id); if (r?.error) throw new Problem('Örnek kayıtlar eklenemedi.', 500); }
}

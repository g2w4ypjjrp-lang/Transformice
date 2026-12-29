import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { PACKAGE_KEYS, scoreBusiness, SECTORS, SECTOR_KEYS, sectorOf } from '../../shared/domain.ts';
import { api, config, q, sb, type Business, type Demo } from '../lib.ts';
import { useStore } from '../store.tsx';
import { Btn, Field, Modal, useRun, type Tone } from '../ui.tsx';
export const sectorLabel = (s: string) => SECTORS[sectorOf(s)].label;
export const SectorSelect = ({ value, onChange, any }: { value: string; onChange: (v: string) => void; any?: string }) => <select className="inp" value={value} onChange={(e) => onChange(e.target.value)}>{any && <option value="">{any}</option>}{SECTOR_KEYS.map((k) => <option key={k} value={k}>{SECTORS[k].plural}</option>)}</select>;
export const DEMO_TONE: Record<string, Tone> = { uretiliyor: 'blue', hata: 'red', taslak: 'amber', paylasildi: 'brand', onaylandi: 'green', yayinda: 'green' };
export const PAY_TONE: Record<string, Tone> = { bekleniyor: 'amber', kapora: 'blue', tamamlandi: 'green', alinmadi: 'red' };
export const isSample = (b?: Business) => !!b?.is_sample;
export function GooglePhoto({ name, alt, className }: { name: string; alt: string; className?: string }) {
  const [u, set] = useState<string | null>(null), [bad, setBad] = useState(false);
  useEffect(() => { let url = '', off = false; void (async () => { try { const { data } = await sb.auth.getSession(), r = await fetch(`/api/places/photo?w=600&name=${encodeURIComponent(name)}`, { headers: { Authorization: `Bearer ${data.session?.access_token}` } }); if (!r.ok) throw 0; url = URL.createObjectURL(await r.blob()); if (off) URL.revokeObjectURL(url); else set(url); } catch { if (!off) setBad(true); } })(); return () => { off = true; if (url) URL.revokeObjectURL(url); }; }, [name]);
  return u ? <img src={u} alt={alt} className={className} /> : <div className={`${className} bg-raised grid place-items-center text-mute`}>{bad && <ImageOff size={20} aria-label="Görsel alınamadı" />}</div>;
}
/** Demo ön izlemesini imzalı bağlantıyla yeni sekmede açar. */
export async function openPreview(d: Demo, path = '') { const w = window.open('', '_blank'); try { const l = await api<{ onizleme: string }>(`/demos/${d.id}/links`); if (path) { await fetch(l.onizleme); } if (w) { w.opener = null; w.location.href = path ? `/d/${d.slug}${path}` : l.onizleme; } } catch (e) { w?.close(); throw e; } }
export const publicUrl = () => config.adres;
export function BusinessForm({ b, onClose }: { b?: Business; onClose: (id?: string) => void }) {
  const { reload, settings } = useStore(), { run, is } = useRun(), [f, set] = useState({ name: b?.name ?? '', sector: b?.sector ?? 'diger', phone: b?.phone ?? '', address: b?.address ?? '', city: b?.city ?? settings.target_city, website: b?.website ?? '', instagram: b?.instagram ?? '', maps_url: b?.maps_url ?? '', services: b?.services ?? '' });
  const inp = (k: keyof typeof f, label: string, hint?: string) => <Field label={label} hint={hint}><input className="inp" value={f[k]} onChange={(e) => set({ ...f, [k]: e.target.value })} required={k === 'name'} maxLength={400} /></Field>;
  const save = () => run('kaydet', async () => {
    const t = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || (['name', 'sector', 'city', 'services'].includes(k) ? v.trim() : null)])), status = !t.website ? 'yok' : b && b.website === t.website ? b.website_status : 'bilinmiyor', row = { ...t, website_status: status }, sc = scoreBusiness({ website_status: status, rating: b?.rating, rating_count: b?.rating_count, phone: t.phone, instagram: t.instagram });
    const r = (b ? await q(sb.from('businesses').update({ ...row, ...sc }).eq('id', b.id).select('id').single()) : await q(sb.from('businesses').insert({ ...row, ...sc, source: 'manuel' }).select('id').single())) as { id: string }; await reload(); onClose(r.id);
  }, b ? 'İşletme güncellendi.' : 'İşletme eklendi.');
  return <Modal title={b ? 'İşletmeyi düzenle' : 'İşletme ekle'} wide onClose={() => onClose()}><form className="grid sm:grid-cols-2 gap-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>{inp('name', 'İşletme adı')}<Field label="Sektör"><SectorSelect value={f.sector} onChange={(sector) => set({ ...f, sector })} /></Field>{inp('phone', 'Telefon', 'Herkese açık iş numarası')}{inp('city', 'İlçe')}{inp('website', 'Web sitesi', 'Yoksa boş bırakın')}{inp('instagram', 'Instagram adresi')}<div className="sm:col-span-2">{inp('address', 'Adres')}</div><div className="sm:col-span-2">{inp('maps_url', 'Google Haritalar bağlantısı')}</div><Field label="Sunduğu hizmetler" className="sm:col-span-2" hint="Demo metinleri bu bilgiyle zenginleşir"><textarea className="inp" value={f.services} onChange={(e) => set({ ...f, services: e.target.value })} maxLength={2000} /></Field><div className="sm:col-span-2 flex justify-end gap-2"><Btn onClick={() => onClose()}>Vazgeç</Btn><Btn kind="primary" type="submit" busy={is('kaydet')}>Kaydet</Btn></div></form></Modal>;
}
export { PACKAGE_KEYS };

// Asistanın ve ana sayfanın yapay zekâ anahtarı olmadan da çalışan, yalnızca kayıtlı veriye dayanan hesapları.
import { DIRECTIONS } from '../engine/design.ts';
import { sectorOf, SECTORS, suggestPackage, type PackageKey } from './domain.ts';
export type Biz = { id: string; name: string; sector: string; website_status: string; priority: number; potential_score: number; rating: number | null; rating_count: number | null; phone: string | null; opted_out_at: string | null; is_sample: boolean; hidden: boolean };
export type Opp = { business_id: string; stage: string; stage_changed_at: string; follow_up_at: string | null };
const OPEN = (s?: string) => s !== 'kazanildi' && s !== 'kaybedildi';
const NO_SITE = ['yok', 'sosyal', 'erisilemiyor'];
export const DAY = 864e5;

export function prioritise<T extends Biz>(biz: T[], opps: Opp[]) {
  const by = new Map(opps.map((o) => [o.business_id, o]));
  return biz.filter((b) => !b.hidden && !b.opted_out_at && ['yeni', 'arastirma', 'demo', 'mesaj'].includes(by.get(b.id)?.stage ?? 'yeni')).sort((a, b) => a.priority - b.priority || b.potential_score - a.potential_score);
}
export const withoutSite = <T extends Biz>(biz: T[]) => biz.filter((b) => !b.hidden && NO_SITE.includes(b.website_status)).sort((a, b) => b.potential_score - a.potential_score);
/** Takip tarihi gelenler ve mesajdan sonra 3 gündür hareketsiz kalanlar. */
export function followUps(biz: Biz[], opps: Opp[], today: string, now = Date.now()) {
  const m = new Map(biz.filter((b) => !b.opted_out_at && !b.hidden).map((b) => [b.id, b]));
  return opps.filter((o) => m.has(o.business_id) && OPEN(o.stage)).flatMap((o) => {
    const b = m.get(o.business_id)!, days = Math.floor((now - Date.parse(o.stage_changed_at)) / DAY);
    if (o.follow_up_at) return o.follow_up_at <= today ? [{ b, o, reason: o.follow_up_at === today ? 'Bugün takip edilecek' : `Takip tarihi ${o.follow_up_at.split('-').reverse().join('.')} günüydü`, late: o.follow_up_at < today }] : [];
    return ['iletisim', 'donus', 'ilgileniyor', 'fiyat'].includes(o.stage) && days >= 3 ? [{ b, o, reason: `${days} gündür hareket yok`, late: days >= 7 }] : [];
  }).sort((a, b) => Number(b.late) - Number(a.late) || b.b.potential_score - a.b.potential_score);
}
export function sectorOpportunity(biz: Biz[], opps: Opp[]) {
  const st = new Map(opps.map((o) => [o.business_id, o.stage])), g = new Map<string, Biz[]>();
  for (const b of biz) if (!b.hidden) g.set(b.sector, [...(g.get(b.sector) ?? []), b]);
  return [...g].map(([sector, l]) => ({ sector, label: SECTORS[sectorOf(sector)].plural, total: l.length, noSite: l.filter((b) => NO_SITE.includes(b.website_status)).length, won: l.filter((b) => st.get(b.id) === 'kazanildi').length, avg: Math.round(l.reduce((a, b) => a + b.potential_score, 0) / l.length) })).sort((a, b) => b.noSite - a.noSite || b.avg - a.avg);
}
export function packageAdvice(b: Biz) { const s = suggestPackage(b), d = DIRECTIONS.find((x) => x.sector === sectorOf(b.sector) && x.tier === s.key)!; return { ...s, key: s.key as PackageKey, design: d.name, designText: d.about_tr }; }

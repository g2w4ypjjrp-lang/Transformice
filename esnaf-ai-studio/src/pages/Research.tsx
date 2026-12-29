import { FileSearch } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { all, dt, type Research } from '../lib.ts';
import { useStore } from '../store.tsx';
import { Btn, Card, Empty, Field, Head, LinkBtn, Sample, SetupNote, SiteTag, Tag, useRun } from '../ui.tsx';
import { sectorLabel, SectorSelect } from './shared.tsx';
import { api } from '../lib.ts';
type R = Pick<Research, 'id' | 'business_id' | 'status' | 'error' | 'created_at'>;
export function ResearchList() {
  const { biz, has } = useStore(), { run, busy } = useRun(), [rs, setRs] = useState<R[]>([]), [t, setT] = useState(''), [sector, setSector] = useState(''), [only, setOnly] = useState('');
  const load = () => all<R>('business_research', 'id,business_id,status,error,created_at').then(setRs).catch(() => {}); useEffect(() => { void load(); }, []);
  const live = rs.some((r) => r.status === 'calisiyor'); useEffect(() => { if (!live) return; const i = setInterval(() => void load(), 4000); return () => clearInterval(i); }, [live]);
  const last = useMemo(() => { const m = new Map<string, R>(); for (const r of rs) if (!m.has(r.business_id)) m.set(r.business_id, r); return m; }, [rs]);
  const list = biz.filter((b) => !b.hidden && (!sector || b.sector === sector) && (!t || b.name.toLocaleLowerCase('tr').includes(t.toLocaleLowerCase('tr'))) && (!only || (only === 'var') === (last.get(b.id)?.status === 'tamam'))).sort((a, b) => a.priority - b.priority || b.potential_score - a.potential_score).slice(0, 100);
  return <><Head title="İşletme Araştırma" text="Yapay zekâ işletmeyi web'de araştırır, mevcut sitesini ve rakiplerini inceler, satış raporu hazırlar." /><div className="grid gap-5">{!has('anthropic') && <SetupNote>Araştırma için yapay zekâ anahtarı gerekiyor.</SetupNote>}
    <Card className="p-5 grid sm:grid-cols-3 gap-4"><Field label="İşletme ara"><input className="inp" type="search" value={t} onChange={(e) => setT(e.target.value)} /></Field><Field label="Sektör"><SectorSelect any="Tümü" value={sector} onChange={setSector} /></Field><Field label="Rapor"><select className="inp" value={only} onChange={(e) => setOnly(e.target.value)}><option value="">Tümü</option><option value="yok">Araştırılmamış</option><option value="var">Raporu hazır</option></select></Field></Card>
    <Card>{list.length ? <ul>{list.map((b, i) => { const r = last.get(b.id); return <li key={b.id} className={`flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-3.5 ${i ? 'border-t border-line' : ''}`}><div className="flex-1 min-w-48"><Link to={`/isletme/${b.id}`} className="font-medium hover:text-brand2">{b.name}</Link> <Sample on={b.is_sample} /><div className="text-mute text-[.9rem]">{sectorLabel(b.sector)}{r?.status === 'hata' && <span className="text-bad">, {r.error}</span>}</div></div><SiteTag s={b.website_status} />{r?.status === 'tamam' ? <><span className="text-soft">{dt(r.created_at)}</span><LinkBtn to={`/isletme/${b.id}?sekme=arastirma`}>Raporu aç</LinkBtn></> : r?.status === 'calisiyor' ? <Tag tone="blue">Araştırılıyor</Tag> : <Btn icon={FileSearch} disabled={!has('anthropic') || b.is_sample} title={b.is_sample ? 'Örnek kayıtlar araştırılamaz' : undefined} busy={busy === b.id} onClick={() => void run(b.id, async () => { await api(`/businesses/${b.id}/research`, {}); await load(); }, 'Araştırma başladı. Birkaç dakika sürebilir.')}>Araştır</Btn>}</li>; })}</ul> : <Empty icon={FileSearch} title="İşletme bulunamadı" text="Önce işletme ekleyin veya filtreyi değiştirin."><LinkBtn to="/kesfet">Esnaf keşfet</LinkBtn></Empty>}</Card></div></>;
}

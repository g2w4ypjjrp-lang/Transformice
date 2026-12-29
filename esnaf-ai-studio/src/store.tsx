import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { all, q, sb, type Business, type Demo, type Integration, type Message, type Opportunity, type Package, type Sale, type Settings } from './lib.ts';
import { Btn, Busy } from './ui.tsx';
type D = { biz: Business[]; opps: Opportunity[]; demos: Demo[]; msgs: Message[]; sales: Sale[]; packs: Package[]; settings: Settings; ints: Integration[] };
type S = D & { reload: () => Promise<void>; bizOf: (id: string) => Business | undefined; oppOf: (id: string) => Opportunity | undefined; has: (p: string) => boolean; pack: (k: string) => Package };
const Ctx = createContext<S>(null!); export const useStore = () => useContext(Ctx);
const DEMO = 'id,business_id,package_key,package_price,slug,panel_code,status,generator,version,error,expires_at,view_count,last_viewed_at,customer_approved_at,customer_approval_note,custom_domain,published_at,created_at,updated_at';
async function fetchAll(): Promise<D> {
  const [biz, opps, demos, msgs, sales, packs, settings, ints] = await Promise.all([all<Business>('businesses', '*', 'discovered_at'), all<Opportunity>('opportunities'), all<Demo>('website_demos', DEMO), all<Message>('whatsapp_messages'), all<Sale>('sales', '*', 'sold_at'), q(sb.from('packages').select('*').order('sort')), q(sb.from('settings').select('*').single()), q(sb.from('integrations').select('provider,secret_hint,config,status,last_error,checked_at'))]);
  return { biz, opps, demos, msgs, sales, packs: packs as Package[], settings: settings as Settings, ints: ints as Integration[] };
}
export function Store({ children }: { children: ReactNode }) {
  const [d, set] = useState<D | null>(null), [err, setErr] = useState(''), seq = useRef(0);
  const reload = useCallback(async () => { const n = ++seq.current; try { const x = await fetchAll(); if (n === seq.current) { set(x); setErr(''); } } catch (e) { setErr((e as Error).message); } }, []);
  useEffect(() => { void reload(); }, [reload]);
  // Demo üretimi arka planda sürerken durumu izler.
  const waiting = d?.demos.some((x) => x.status === 'uretiliyor'); useEffect(() => { if (!waiting) return; const t = setInterval(() => void reload(), 3000); return () => clearInterval(t); }, [waiting, reload]);
  const v = useMemo<S | null>(() => { if (!d) return null; const b = new Map(d.biz.map((x) => [x.id, x])), o = new Map(d.opps.map((x) => [x.business_id, x])); return { ...d, reload, bizOf: (id) => b.get(id), oppOf: (id) => o.get(id), has: (p) => d.ints.some((i) => i.provider === p), pack: (k) => d.packs.find((p) => p.key === k)! }; }, [d, reload]);
  if (!v) return err ? <div className="grid place-content-center min-h-dvh text-center p-6"><h1 className="text-xl font-semibold">Veriler yüklenemedi</h1><p className="text-soft mt-2 mb-5 max-w-sm">Veritabanına ulaşılamıyor. Bağlantınızı kontrol edin.</p><Btn kind="primary" onClick={() => void reload()}>Tekrar dene</Btn></div> : <Busy text="Verileriniz getiriliyor" />;
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

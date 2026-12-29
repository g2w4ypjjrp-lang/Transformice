import { AlertTriangle, CheckCircle2, Loader2, X, type LucideIcon } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { WEBSITE_STATUS } from '../shared/domain.ts';
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
type Kind = 'primary' | 'ghost' | 'soft' | 'danger' | 'wa';
const K: Record<Kind, string> = { primary: 'bg-brand text-onbrand hover:bg-brand2 font-semibold', soft: 'bg-raised text-ink hover:bg-line border border-line2', ghost: 'text-soft hover:text-ink hover:bg-raised', danger: 'text-bad border border-bad/40 hover:bg-bad/10', wa: 'bg-[#1fa463] text-[#04160d] hover:bg-[#2bbb74] font-semibold' };
const base = 'inline-flex items-center justify-center gap-2 rounded-lg min-h-10 px-4 py-2 text-[.93rem] transition-colors duration-150 disabled:opacity-50 text-center leading-tight';
export function Btn({ kind = 'soft', busy, icon: I, children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: Kind; busy?: boolean; icon?: LucideIcon }) {
  return <button type="button" {...p} disabled={p.disabled || busy} className={cx(base, K[kind], !children && 'px-2.5', className)}>{busy ? <Loader2 size={17} className="animate-spin" /> : I && <I size={17} aria-hidden />}{children}</button>;
}
export function LinkBtn({ to, href, kind = 'soft', icon: I, children, className }: { to?: string; href?: string; kind?: Kind; icon?: LucideIcon; children: ReactNode; className?: string }) {
  const c = cx(base, K[kind], className), b = <>{I && <I size={17} aria-hidden />}{children}</>; return to ? <Link to={to} className={c}>{b}</Link> : <a href={href} target="_blank" rel="noopener noreferrer" className={c}>{b}</a>;
}
export const Card = ({ children, className, title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) => <section className={cx('rounded-xl bg-panel border border-line min-w-0', className)}>{title && <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3"><h2 className="text-[1.02rem] font-semibold">{title}</h2>{action}</header>}{children}</section>;
export const Head = ({ title, text, children }: { title: ReactNode; text?: ReactNode; children?: ReactNode }) => <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 mb-6"><div className="max-w-2xl min-w-0"><h1 className="text-[1.65rem] leading-tight font-semibold">{title}</h1>{text && <p className="text-soft mt-1.5">{text}</p>}</div>{children && <div className="flex flex-wrap gap-2">{children}</div>}</div>;
export type Tone = 'red' | 'amber' | 'green' | 'gray' | 'blue' | 'brand';
const T: Record<Tone, string> = { red: 'text-bad bg-bad/12', amber: 'text-warn bg-warn/12', green: 'text-ok bg-ok/12', gray: 'text-soft bg-raised', blue: 'text-info bg-info/12', brand: 'text-brand2 bg-brand/14' };
export const Tag = ({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) => <span className={cx('inline-flex items-center rounded-md px-2 py-0.5 text-[.82rem] font-medium whitespace-nowrap', T[tone])}>{children}</span>;
export const SiteTag = ({ s }: { s: string }) => { const w = WEBSITE_STATUS[s] ?? WEBSITE_STATUS.bilinmiyor; return <Tag tone={w.tone}>{w.label}</Tag>; };
export const Sample = ({ on }: { on: boolean }) => (on ? <Tag tone="blue">Örnek veri</Tag> : null);
export const Score = ({ n }: { n: number }) => <span className="inline-flex items-center gap-2 tabular-nums" title={`Müşteri potansiyeli: ${n}/100`}><span className="w-14 h-1.5 rounded-full bg-line overflow-hidden" aria-hidden><span className="block h-full bg-brand rounded-full" style={{ width: `${n}%` }} /></span>{n}</span>;
export const Empty = ({ icon: I, title, text, children }: { icon: LucideIcon; title: string; text?: string; children?: ReactNode }) => <div className="text-center px-6 py-14 max-w-md mx-auto"><I size={30} className="mx-auto text-mute" aria-hidden /><h3 className="font-semibold mt-3">{title}</h3>{text && <p className="text-soft mt-1.5">{text}</p>}{children && <div className="flex flex-wrap justify-center gap-2 mt-5">{children}</div>}</div>;
export const Note = ({ tone = 'amber', children, action }: { tone?: 'amber' | 'red' | 'blue'; children: ReactNode; action?: ReactNode }) => <div role={tone === 'red' ? 'alert' : undefined} className={cx('rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3', T[tone])}><div className="flex gap-2.5 min-w-0 flex-1"><AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /><div className="text-ink min-w-0">{children}</div></div>{action}</div>;
/** Anahtar yoksa sahte sonuç yerine kurulum yönlendirmesi. */
export const SetupNote = ({ children }: { children: ReactNode }) => <Note action={<LinkBtn to="/api-ayarlari" kind="primary">Anahtarı ekle</LinkBtn>}>{children}</Note>;
export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) { return <label className={cx('block min-w-0', className)}><span className="block text-[.9rem] text-soft mb-1.5">{label}</span>{children}{hint && <span className="block text-[.85rem] text-mute mt-1.5">{hint}</span>}</label>; }
export const Busy = ({ text = 'Yükleniyor' }: { text?: string }) => <div className="grid place-items-center py-24 text-soft" role="status"><Loader2 className="animate-spin mb-3" aria-hidden />{text}</div>;

export function Modal({ title, onClose, children, wide, side }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; side?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId(); useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  return <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }} className={cx('bg-panel text-ink border border-line2 backdrop:bg-black/65 p-0 overflow-hidden', side ? 'yan ml-auto mr-0 my-0 h-dvh max-h-dvh w-full max-w-lg border-y-0 border-r-0' : cx('gir m-auto rounded-2xl w-[calc(100%-1.5rem)] max-h-[92dvh]', wide ? 'max-w-3xl' : 'max-w-lg'))}>
    <div className={cx('flex flex-col', side ? 'h-dvh' : 'max-h-[92dvh]')}><header className="flex items-center justify-between gap-4 pl-5 pr-3 py-3 border-b border-line"><h2 id={id} className="font-semibold text-lg">{title}</h2><Btn kind="ghost" icon={X} onClick={onClose} aria-label="Kapat" /></header><div className="p-5 overflow-y-auto flex-1">{children}</div></div></dialog>;
}
type Say = (m: string, bad?: boolean) => void; type Ask = (o: { title: string; text: string; ok: string; danger?: boolean }) => Promise<boolean>;
const Ctx = createContext<{ say: Say; confirm: Ask }>(null!); export const useSay = () => useContext(Ctx);
export function Feedback({ children }: { children: ReactNode }) {
  const [l, set] = useState<{ id: number; m: string; bad?: boolean }[]>([]), [c, ask] = useState<(Parameters<Ask>[0] & { done: (v: boolean) => void }) | null>(null), n = useRef(0), host = useRef<HTMLDivElement>(null);
  const say = useCallback<Say>((m, bad) => { const id = ++n.current; set((x) => [...x.slice(-2), { id, m, bad }]); setTimeout(() => set((x) => x.filter((y) => y.id !== id)), bad ? 9000 : 4500); }, []);
  const confirm = useCallback<Ask>((o) => new Promise((done) => ask({ ...o, done })), []), close = (v: boolean) => { c?.done(v); ask(null); };
  useEffect(() => { const h = host.current as (HTMLDivElement & { popover: string }) | null; if (!h) return; try { h.hidePopover(); } catch { /* kapalı */ } if (l.length) h.showPopover(); }, [l]);
  return <Ctx.Provider value={{ say, confirm }}>{children}{c && <Modal title={c.title} onClose={() => close(false)}><p className="text-soft">{c.text}</p><div className="flex justify-end gap-2 mt-6"><Btn onClick={() => close(false)}>Vazgeç</Btn><Btn kind={c.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{c.ok}</Btn></div></Modal>}
    <div ref={host} popover="manual" role="status" className="fixed inset-auto bottom-4 right-4 left-4 sm:left-auto m-0 bg-transparent border-0 p-0 sm:w-96 overflow-visible">{l.map((t) => <div key={t.id} className="gir mt-2 flex gap-3 items-start bg-raised text-ink border border-line2 rounded-xl px-4 py-3 shadow-2xl">{t.bad ? <AlertTriangle size={19} className="text-bad shrink-0 mt-0.5" /> : <CheckCircle2 size={19} className="text-ok shrink-0 mt-0.5" />}<span className="flex-1">{t.m}</span><button aria-label="Bildirimi kapat" onClick={() => set((x) => x.filter((y) => y.id !== t.id))} className="text-mute hover:text-ink p-0.5"><X size={16} /></button></div>)}</div></Ctx.Provider>;
}
/** Bir işlemi çalıştırır; meşgul durumunu tutar, hatayı bildirir. */
export function useRun() {
  const { say } = useSay(), [busy, set] = useState<string | null>(null);
  const run = useCallback(async <T,>(k: string, fn: () => Promise<T>, ok?: string): Promise<T | undefined> => { set(k); try { const r = await fn(); if (ok) say(ok); return r; } catch (e) { say((e as Error).message, true); return undefined; } finally { set(null); } }, [say]);
  return { run, busy, is: (k: string) => busy === k };
}
export const Tabs = <T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) => <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line mb-5">{items.map(([k, l]) => <button key={k} role="tab" aria-selected={k === value} onClick={() => onChange(k)} className={cx('px-3.5 py-2.5 whitespace-nowrap border-b-2 -mb-px transition-colors', k === value ? 'border-brand text-ink' : 'border-transparent text-mute hover:text-ink')}>{l}</button>)}</div>;

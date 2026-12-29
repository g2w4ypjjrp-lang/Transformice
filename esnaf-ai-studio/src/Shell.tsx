import { BarChart3, Bot, FileSearch, HandCoins, Home, KeyRound, LayoutTemplate, LogOut, Menu, MessageCircle, MonitorSmartphone, Settings, Sparkles, Store as Shop, Tags, UsersRound, WandSparkles, X, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Assistant } from './pages/Assistant.tsx';
import { Builder } from './pages/Builder.tsx';
import { Crm } from './pages/Crm.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { DemoPage, Demos } from './pages/Demos.tsx';
import { Detail } from './pages/Detail.tsx';
import { Discover } from './pages/Discover.tsx';
import { Integrations } from './pages/Integrations.tsx';
import { Messages } from './pages/Messages.tsx';
import { Packages, SettingsPage, Templates } from './pages/Manage.tsx';
import { Reports, Sales } from './pages/Money.tsx';
import { ResearchList } from './pages/Research.tsx';
import { sb } from './lib.ts';
import { useStore } from './store.tsx';
import { Btn, cx, Empty, LinkBtn, Modal } from './ui.tsx';
const MENU: [string, string, LucideIcon][] = [['/', 'Ana Sayfa', Home], ['/kesfet', 'Esnaf Keşfet', Shop], ['/arastirma', 'İşletme Araştırma', FileSearch], ['/olusturucu', 'Yapay Zekâ Web Sitesi Oluşturucu', WandSparkles], ['/demolar', 'Hazırlanan Demolar', MonitorSmartphone], ['/mesajlar', 'WhatsApp Mesajları', MessageCircle], ['/musteriler', 'Müşteri Yönetimi', UsersRound], ['/satislar', 'Satış Takibi', HandCoins], ['/raporlar', 'Gelir Raporları', BarChart3], ['/sablonlar', 'Web Sitesi Şablonları', LayoutTemplate], ['/paketler', 'Fiyat Paketleri', Tags], ['/api-ayarlari', 'API Ayarları', KeyRound], ['/ayarlar', 'Sistem Ayarları', Settings]];
export function Shell({ email }: { email: string }) {
  const { settings } = useStore(), [open, setOpen] = useState(false), [bot, setBot] = useState(false), { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); document.title = `${MENU.find(([p]) => (p === '/' ? pathname === p : pathname.startsWith(p)))?.[1] ?? 'İşletme'} | Esnaf AI Studio`; }, [pathname]);
  const nav = <><div className="px-5 pt-5 pb-4 flex items-center gap-3"><span className="size-9 rounded-lg bg-brand/15 text-brand2 grid place-items-center"><Shop size={20} aria-hidden /></span><div className="min-w-0"><div className="font-bold tracking-tight">Esnaf AI Studio</div><div className="text-mute text-[.84rem] truncate">{settings.agency_name}</div></div></div>
    <nav aria-label="Ana menü" className="flex-1 overflow-y-auto px-3 pb-3 grid gap-0.5 content-start">{MENU.map(([to, l, I]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 py-2 min-h-10 leading-snug text-[.93rem] transition-colors', isActive ? 'bg-raised text-ink font-semibold' : 'text-soft hover:text-ink hover:bg-raised/60')}>{({ isActive }) => <><I size={18} className={cx('shrink-0', isActive && 'text-brand')} aria-hidden />{l}</>}</NavLink>)}</nav>
    <div className="border-t border-line p-3 flex items-center gap-2"><span className="text-[.84rem] text-mute truncate flex-1 pl-2">{email}</span><Btn kind="ghost" icon={LogOut} aria-label="Çıkış yap" title="Çıkış yap" onClick={() => void sb.auth.signOut()} /></div></>;
  return <div className="lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)] min-h-dvh"><aside className="hidden lg:flex flex-col sticky top-0 h-dvh bg-[#0e1520] border-r border-line">{nav}</aside>
    <header className="lg:hidden sticky top-0 z-30 bg-[#0e1520] border-b border-line flex items-center gap-2 px-3 h-14"><Btn kind="ghost" icon={Menu} aria-label="Menüyü aç" onClick={() => setOpen(true)} /><b className="flex-1">Esnaf AI Studio</b><Btn kind="ghost" icon={Bot} aria-label="Asistanı aç" onClick={() => setBot(true)} /></header>
    {open && <div className="lg:hidden fixed inset-0 z-40 bg-black/60" onClick={() => setOpen(false)}><div className="bg-[#0e1520] h-dvh w-[19rem] max-w-[88vw] flex flex-col relative" onClick={(e) => e.stopPropagation()}><Btn kind="ghost" icon={X} aria-label="Menüyü kapat" className="absolute right-2 top-4" onClick={() => setOpen(false)} />{nav}</div></div>}
    <main className="px-4 sm:px-7 xl:px-10 py-7 min-w-0 max-w-[1500px] w-full mx-auto"><Routes>
      <Route path="/" element={<Dashboard />} /><Route path="/kesfet" element={<Discover />} /><Route path="/arastirma" element={<ResearchList />} /><Route path="/isletme/:id" element={<Detail />} /><Route path="/olusturucu" element={<Builder />} /><Route path="/demolar" element={<Demos />} /><Route path="/demolar/:id" element={<DemoPage />} /><Route path="/mesajlar" element={<Messages />} /><Route path="/musteriler" element={<Crm />} /><Route path="/satislar" element={<Sales />} /><Route path="/raporlar" element={<Reports />} /><Route path="/sablonlar" element={<Templates />} /><Route path="/paketler" element={<Packages />} /><Route path="/api-ayarlari" element={<Integrations />} /><Route path="/ayarlar" element={<SettingsPage />} />
      <Route path="*" element={<Empty icon={Shop} title="Sayfa bulunamadı"><LinkBtn to="/">Ana sayfaya dön</LinkBtn></Empty>} /></Routes></main>
    <button onClick={() => setBot(true)} className="hidden lg:inline-flex fixed bottom-6 right-6 z-20 items-center gap-2.5 rounded-full bg-raised border border-line2 hover:border-brand px-5 h-12 shadow-xl transition-colors font-medium"><Sparkles size={18} className="text-brand" aria-hidden />Asistan</button>
    {bot && <Modal title="Satış asistanı" side onClose={() => setBot(false)}><Assistant close={() => setBot(false)} /></Modal>}</div>;
}

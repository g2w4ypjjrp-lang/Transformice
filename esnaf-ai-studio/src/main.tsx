import type { Session } from '@supabase/supabase-js';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './app.css';
import { Auth } from './pages/Auth.tsx';
import { boot, config, sb } from './lib.ts';
import { Shell } from './Shell.tsx';
import { Store } from './store.tsx';
import { Btn, Busy, Feedback } from './ui.tsx';
function App() {
  const [state, set] = useState<'yukleniyor' | 'hata' | 'hazir'>('yukleniyor'), [s, setS] = useState<Session | null>(null);
  useEffect(() => { let off = () => {}; boot().then(async () => { const { data } = await sb.auth.getSession(); setS(data.session); off = sb.auth.onAuthStateChange((_, x) => setS(x)).data.subscription.unsubscribe; set('hazir'); }).catch(() => set('hata')); return () => off(); }, []);
  if (state === 'yukleniyor') return <Busy />;
  if (state === 'hata' || !config.veritabani) return <div className="grid place-content-center min-h-dvh text-center p-6"><h1 className="text-xl font-semibold">{state === 'hata' ? 'Sunucuya ulaşılamıyor' : 'Veritabanı hazır değil'}</h1><p className="text-soft mt-2 mb-5 max-w-md">{state === 'hata' ? 'Sunucunun çalıştığından emin olup tekrar deneyin.' : 'Supabase bağlantısı veya tablolar eksik. README dosyasındaki kurulum adımlarını tamamlayın.'}</p><Btn kind="primary" onClick={() => location.reload()}>Tekrar dene</Btn></div>;
  return s ? <Store key={s.user.id}><Shell email={s.user.email ?? ''} /></Store> : <Auth />;
}
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><Feedback><App /></Feedback></BrowserRouter></StrictMode>);

import { useState, type FormEvent } from 'react';
import { api, config, sb } from '../lib.ts';
import { Btn, Field, Note } from '../ui.tsx';
export function Auth() {
  const [setup, setSetup] = useState(!config.kurulu), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function go(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; setErr(''); setBusy(true);
    try { if (setup) { await api('/setup', f); config.kurulu = true; } const { error } = await sb.auth.signInWithPassword({ email: f.eposta, password: f.parola }); if (error) { if (setup) setSetup(false); throw new Error(error.status === 400 ? 'E-posta veya parola hatalı.' : 'Giriş yapılamadı. Biraz sonra tekrar deneyin.'); } } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }
  return <main className="min-h-dvh grid lg:grid-cols-[1.1fr_1fr]"><div className="hidden lg:block relative overflow-hidden bg-black"><img src="/_site/foto/oto-genesis.webp" alt="" className="absolute left-[8%] w-[84%] top-[38%]" /><div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(185,60,60,.42),transparent_62%)] mix-blend-screen" /><p className="absolute left-12 bottom-12 right-12 text-3xl font-semibold leading-tight max-w-lg">Esnafı bul, sitesini hazırla, satışı kapat.</p></div>
    <div className="grid place-items-center p-6"><form onSubmit={go} className="w-full max-w-sm grid gap-4"><div><h1 className="text-2xl font-semibold">{setup ? 'Hesabınızı oluşturun' : 'Giriş yapın'}</h1><p className="text-soft mt-1">{setup ? 'Sistem tek kullanıcılıdır. Bu hesap sahibin hesabı olur.' : 'Esnaf AI Studio yönetim paneli'}</p></div>
      {setup && !config.kurulumKodu && <Note tone="red">Sunucuda SETUP_CODE tanımlı değil. Tanımlayıp sunucuyu yeniden başlatın.</Note>}{err && <Note tone="red">{err}</Note>}
      {setup && <><Field label="Kurulum kodu" hint="Sunucunuzdaki SETUP_CODE değeri"><input className="inp" name="kod" type="password" required autoComplete="off" /></Field><Field label="Adınız"><input className="inp" name="ad" required maxLength={80} autoComplete="name" /></Field></>}
      <Field label="E-posta"><input className="inp" name="eposta" type="email" required autoComplete="username" /></Field><Field label="Parola" hint={setup ? 'En az 10 karakter' : undefined}><input className="inp" name="parola" type="password" required minLength={setup ? 10 : 1} autoComplete={setup ? 'new-password' : 'current-password'} /></Field>
      <Btn kind="primary" type="submit" busy={busy}>{setup ? 'Hesabı oluştur' : 'Giriş yap'}</Btn></form></div></main>;
}

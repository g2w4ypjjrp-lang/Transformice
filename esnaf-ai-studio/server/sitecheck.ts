// İşletmenin mevcut sitesini güvenle açıp teknik durumunu ölçer. İç ağ adreslerine istek atılamaz (SSRF koruması).
import { lookup as dns, type LookupAddress } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';
import { isSocial } from './places.ts';
const blocked = new BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) blocked.addSubnet(a, n, 'ipv4');
/** IPv6'da yalnızca genel (2000::/3) adreslere izin verilir; tünel ve belge aralıkları hariç. */
const v6ok = new BlockList(); v6ok.addSubnet('2000::', 3, 'ipv6');
const v6bad = new BlockList(); for (const [a, n] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16]] as const) v6bad.addSubnet(a, n, 'ipv6');
export const publicIp = (ip: string) => (isIP(ip) === 4 ? !blocked.check(ip, 'ipv4') : isIP(ip) === 6 ? v6ok.check(ip, 'ipv6') && !v6bad.check(ip, 'ipv6') : false);
/** Doğrulanan adresle bağlanılan adres aynıdır; DNS sonradan değişse de iç ağa gidilemez. */
const safeLookup: LookupFunction = (host, o, cb) => dns(host, { ...o, all: true }, (e, list) => {
  if (e) return cb(e, '', 4);
  const l = (list as unknown as LookupAddress[]).filter((x) => publicIp(x.address)); if (!l.length) return cb(new Error('izin verilmeyen adres'), '', 4);
  return (o as { all?: boolean }).all ? (cb as unknown as (e: null, l: LookupAddress[]) => void)(null, l) : cb(null, l[0].address, l[0].family);
});
type Got = { url: URL; status: number; html: string; ms: number; bytes: number };
export function safeUrl(raw: string, base?: string) {
  const u = new URL(raw, base), h = u.hostname.replace(/^\[|\]$/g, '');
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || (u.port && !['80', '443'].includes(u.port)) || (isIP(h) ? !publicIp(h) : !h.includes('.'))) throw new Error('izin verilmeyen adres');
  return u;
}
function get(u: URL): Promise<{ status: number; location?: string; html: string; bytes: number }> {
  return new Promise((ok, no) => {
    const req = (u.protocol === 'https:' ? https : http).get(u, { lookup: safeLookup, agent: false, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SiteKontrol/1.0)', Accept: 'text/html,*/*;q=0.5', 'Accept-Language': 'tr', 'Accept-Encoding': 'identity' } }, (r) => {
      const s = r.statusCode ?? 0; if (s >= 300 && s < 400 && r.headers.location) { r.destroy(); clearTimeout(t); return ok({ status: s, location: r.headers.location, html: '', bytes: 0 }); }
      const parts: Buffer[] = []; let n = 0; const end = () => { clearTimeout(t); ok({ status: s, html: Buffer.concat(parts).toString('utf8'), bytes: n }); };
      r.on('data', (b: Buffer) => { n += b.length; parts.push(b); if (n > 1.5e6) { end(); r.destroy(); } }); r.on('end', end); r.on('error', no);
    });
    const t = setTimeout(() => req.destroy(new Error('zaman aşımı')), 12000); req.on('error', (e) => { clearTimeout(t); no(e); });
  });
}
async function load(raw: string): Promise<Got> {
  let u = safeUrl(raw); const t = Date.now();
  for (let i = 0; i < 5; i++) { const r = await get(u); if (!r.location) return { url: u, status: r.status, html: r.html, bytes: r.bytes, ms: Date.now() - t }; u = safeUrl(r.location, u.href); }
  throw new Error('çok fazla yönlendirme');
}
export type Check = { status: string; summary: string; findings: string[]; good: string[]; url: string; ms?: number; title?: string; text?: string };
export function analyse(html: string, url: URL, ms: number, year = new Date().getFullYear()): Check {
  const bad: string[] = [], good: string[] = []; const has = (r: RegExp) => r.test(html), title = html.match(/<title[^>]*>([^<]{0,200})/i)?.[1].trim() ?? '';
  const https_ = url.protocol === 'https:', mobile = has(/<meta[^>]+name=["']?viewport/i); (https_ ? good : bad).push(https_ ? 'Güvenli bağlantı (HTTPS) var' : 'Güvenli bağlantı (HTTPS) yok'); (mobile ? good : bad).push(mobile ? 'Mobil görünüm tanımlı' : 'Mobil uyum tanımı yok');
  const text = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\s+/g, ' ').trim();
  const years = [...text.matchAll(/(?:©|&copy;|copyright|telif)[^0-9]{0,30}((?:19|20)\d\d)(?:\s*[-–]\s*((?:19|20)\d\d))?/gi)].map((m) => Number(m[2] ?? m[1])), last = years.length ? Math.max(...years) : null;
  const legacy = has(/<(font|center|marquee|frameset|blink)\b/i) || has(/\.swf\b/i) || has(/<table[^>]+(cellpadding|bgcolor|background)=/i);
  if (legacy) bad.push('Eski HTML yapısı kullanılıyor'); if (last && last <= year - 4) bad.push(`Telif yılı ${last} olarak kalmış`);
  if (!title) bad.push('Sayfa başlığı yok'); else good.push('Sayfa başlığı var');
  if (!has(/<meta[^>]+name=["']?description/i)) bad.push('Arama motoru açıklaması yok');
  if (!has(/<h1\b/i)) bad.push('Ana başlık (h1) yok');
  const contact = has(/wa\.me|api\.whatsapp|href=["']tel:/i); (contact ? good : bad).push(contact ? 'Telefon veya WhatsApp bağlantısı var' : 'Tıklanabilir telefon veya WhatsApp yok');
  if (text.length < 350 && !has(/id=["'](root|app|__next)["']/i)) bad.push('Sayfada çok az içerik var'); if (ms > 5000) bad.push(`Yavaş açılıyor (${(ms / 1000).toFixed(1).replace('.', ',')} sn)`);
  const status = legacy || (last && last <= year - 6) ? 'eski' : !mobile ? 'mobil_degil' : bad.length >= 3 ? 'zayif' : 'iyi';
  return { status, findings: bad, good, url: url.href, ms, title, text: text.slice(0, 6000), summary: bad.length ? `${bad.length} iyileştirme noktası bulundu.` : 'Belirgin bir teknik sorun bulunmadı.' };
}
export async function checkSite(website: string | null): Promise<Check> {
  if (!website) return { status: 'yok', summary: 'Kayıtlı bir web sitesi yok.', findings: ['Web sitesi yok'], good: [], url: '' };
  const raw = /^https?:\/\//i.test(website) ? website : 'http://' + website;
  if (isSocial(raw)) return { status: 'sosyal', summary: 'Web sitesi yerine sosyal medya sayfası kullanılıyor.', findings: ['Kendine ait web sitesi yok'], good: [], url: raw };
  try {
    const r = await load(raw); if (isSocial(r.url.href)) return { status: 'sosyal', summary: 'Adres sosyal medya sayfasına yönleniyor.', findings: ['Kendine ait web sitesi yok'], good: [], url: r.url.href };
    // Bot koruması siteyi kapalı göstermez: durum bilinmiyor kalır.
    if ([401, 403, 429, 503].includes(r.status)) return { status: 'bilinmiyor', summary: `Site otomatik kontrole izin vermedi (${r.status}). Tarayıcıda elle kontrol edin.`, findings: [], good: [], url: r.url.href };
    if (r.status >= 400) return { status: 'erisilemiyor', summary: `Site ${r.status} hatası veriyor.`, findings: [`Site ${r.status} hatası veriyor`], good: [], url: r.url.href };
    return analyse(r.html, r.url, r.ms);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code ?? '', msg = (e as Error).message;
    if (msg === 'izin verilmeyen adres' || /Invalid URL/.test(msg)) return { status: 'bilinmiyor', summary: 'Web adresi geçersiz.', findings: [], good: [], url: raw };
    const why = code === 'ENOTFOUND' ? 'Alan adı bulunamadı' : /CERT|SSL|TLS|ALT/i.test(code) ? 'Güvenlik sertifikası hatalı' : msg === 'zaman aşımı' ? 'Site zamanında yanıt vermedi' : 'Siteye bağlanılamadı';
    return { status: 'erisilemiyor', summary: why + '.', findings: [why], good: [], url: raw };
  }
}

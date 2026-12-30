import { normalizePhone, type PackageKey } from '../shared/domain.ts';
import { PACKS } from './content.ts';
import { FACES, FONTS, contrast, inkOn, isDark, mix, readable } from './design.ts';
import library from './photos.json' with { type: 'json' };
import { CAPS, type Item, type Page, type Section, type SiteSpec } from './spec.ts';

type Photo = { file: string; w: number; h: number; credit: string; source: string; pos?: string; cut?: boolean; ust?: boolean; ground?: number; scene?: string; star?: number };
const PHOTOS = library as unknown as Record<string, Record<string, Photo[]>>;
export type Ctx = { base: string; origin: string; mode: 'demo' | 'yayin' | 'statik'; assets?: string; notice?: string };
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const nl = (s: string) => esc(s).replace(/\n/g, '<br>');
const num = (n: number) => new Intl.NumberFormat('tr-TR').format(n);
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>', plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9a4.2 4.2 0 0 1 8-2 4.2 4.2 0 0 1 8 2c0 6-8 11-8 11z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true" class="fill"><path d="M12 2.2a9.7 9.7 0 0 0-8.3 14.7L2.3 21.8l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.6c-1.500 0-3-.4-4.200-1.200l-.3-.2-3 .8.8-2.900-.2-.3A7.900 7.900 0 1 1 12 19.800zm4.500-5.900c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.500 6.500 0 0 1-3.200-2.800c-.2-.4.2-.4.7-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.8.9-1 1.900-.5 3.100a10 10 0 0 0 4 4.300c2.300 1 2.800.8 3.700.7.6-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.1-1.200z"/></svg>',
};

export function render(spec: SiteSpec, path: string, ctx: Ctx): { status: number; html: string } {
  const S = new Site(spec, ctx), [a = '', b, ...rest] = path.replace(/^\/+|\/+$/g, '').split('/');
  const page = spec.pages.find((p) => p.slug === a), cat = PACKS[spec.sector].slugs.catalog;
  if (page && !b) return { status: 200, html: S.page(page) };
  if (a === cat && b && !rest.length && S.caps.details) { const it = spec.items.find((i) => i.id === b && i.status !== 'gizli'); if (it) return { status: 200, html: S.detail(it) }; }
  return { status: 404, html: S.shell('Sayfa bulunamadı', '', `<section class="sec head"><h1>Bu sayfa bulunamadı</h1><p class="lead">Bağlantı değişmiş olabilir.</p><a class="btn" href="${S.u()}">Ana sayfaya dön</a></section>`, a, true) };
}

class Site {
  caps; seen = 0; pack: PackageKey; items: Item[];
  constructor(public s: SiteSpec, public c: Ctx) { this.pack = s.pack; this.caps = CAPS[s.pack]; this.items = s.items.filter((i) => i.status !== 'gizli'); }
  u(p = '') { return this.c.mode === 'statik' ? `${this.c.base}${p ? p.replaceAll('/', '--') : 'index'}.html` : `${this.c.base}/${p}`.replace(/\/$/, '') || '/'; }
  a(f: string) { return `${this.c.assets ?? ''}/_site/${f}`; }
  has(slug: string) { return this.s.pages.some((p) => p.slug === slug); }
  get catalogSlug() { return PACKS[this.s.sector].slugs.catalog; }
  get bookingSlug() { const x = PACKS[this.s.sector].slugs.booking; return this.caps.booking && this.has(x) ? x : ''; }
  wa(text: string) { const p = normalizePhone(this.s.business.phone); return p ? `https://wa.me/${p}?text=${encodeURIComponent(text)}` : ''; }
  get action() { return this.bookingSlug ? this.u(this.bookingSlug) : this.has('teklif') ? this.u('teklif') : this.has('iletisim') ? this.u('iletisim') : this.wa('Merhaba, bilgi almak istiyorum.') || this.u(); }
  get actionLabel() { return this.bookingSlug ? this.s.labels.booking.replace(/^Online /, '').replace(/^./, (x) => x.toLocaleUpperCase('tr')) : this.has('teklif') ? 'Teklif al' : 'Bize ulaşın'; }

  photo(kind: string, n: number): Photo | undefined { const l = PHOTOS[this.s.sector]?.[kind]; return l?.length ? l[n % l.length] : undefined; }
  credits = new Map<string, string>();
  img(o: { image?: string | null; credit?: string; kind?: string; n?: number; alt: string; cls?: string; eager?: boolean; sizes?: string }) {
    const cls = `ph ${o.cls ?? ''}`, load = o.eager ? 'fetchpriority="high"' : 'loading="lazy"';
    if (o.image) { if (o.credit) this.credits.set(o.credit, ''); return `<figure class="${cls}"><img src="${esc(o.image)}" alt="${esc(o.alt)}" ${load} decoding="async"></figure>`; }
    const p = o.kind ? this.photo(o.kind, o.n ?? 0) : undefined;
    if (!p) return `<figure class="${cls} empty" role="img" aria-label="${esc(o.alt)}"><span>${esc(o.alt)}</span><small>Fotoğraf eklenecek</small></figure>`;
    this.credits.set(p.credit, p.source);
    const f = p.file.replace(/\.webp$/, '');
    // Ayrılmış gerçek fotoğraf: ışığı ve zemini CSS'te kurulan stüdyo sahnesine yerleşir.
    if (p.cut) return `<figure class="${cls} sahne${p.ust ? ' ust' : ''}" style="--sc:${p.scene};--gr:${p.ground};--oy:${(p.ust ? (p.h - 261) / p.w : (p.ground! * p.h - 63) / p.w).toFixed(3)}"><div class="arac" style="aspect-ratio:${p.w}/${p.h}"><img src="${this.a(`foto/${f}.webp`)}" srcset="${this.a(`foto/${f}-800.webp`)} 900w, ${this.a(`foto/${f}.webp`)} ${p.w}w" sizes="${o.sizes ?? '(max-width:800px) 90vw, 50vw'}" width="${p.w}" height="${p.h}" alt="${esc(o.alt)}" ${load} decoding="async"><i style="--m:url(${this.a(`foto/${f}-m.webp`)})"></i></div></figure>`;
    return `<figure class="${cls}"><img src="${this.a(`foto/${f}.webp`)}" srcset="${this.a(`foto/${f}-800.webp`)} 800w, ${this.a(`foto/${f}.webp`)} ${p.w}w" sizes="${o.sizes ?? '(max-width:800px) 100vw, 50vw'}" width="${p.w}" height="${p.h}" alt="${esc(o.alt)}" ${load} decoding="async"${p.pos ? ` style="object-position:${p.pos}"` : ''}></figure>`;
  }
  photoOf(i: Item) { return i.image ? undefined : this.photo(i.art, this.s.items.filter((x) => x.art === i.art).indexOf(i)); }
  /** Açılış sahnesinde gösterilecek kayıtlar: arka planı ayrılmış ürünler önde, ardından fotoğrafı olanlar. */
  studio() { const sc = (i: Item) => ((this.photoOf(i)?.cut ? 100 : 0) + (this.photoOf(i)?.star ?? 0)), seen = new Set<string>(); return this.items.filter((i) => i.status === 'aktif' && (i.image || this.photoOf(i))).sort((a, b) => sc(b) - sc(a)).filter((i) => { const k = i.image ?? this.photoOf(i)!.file; return !seen.has(k) && !!seen.add(k); }); }
  /** Bölüm zeminlerinde kullanılan galeri fotoğrafı. */
  back(n: number) { const g = this.s.gallery.filter((p) => p.image || (p.art && !this.photo(p.art, 0)?.cut)); if (!g.length) return ''; const p = g[n % g.length]; return this.img({ image: p.image, credit: p.credit, kind: p.art, alt: '', cls: 'zem', sizes: '100vw' }); }
  itemImg(i: Item, cls = '', o: { eager?: boolean; sizes?: string } = {}) { return this.img({ image: i.image, credit: i.credit, kind: i.art, n: this.s.items.filter((x) => x.art === i.art).indexOf(i), alt: i.title, cls, ...o }); }
  heroImg(cls = '', n = 0) { const h = this.s.heroImage; return this.img({ image: h.image, credit: h.credit, kind: PHOTOS[this.s.sector]?.[`hero-${this.pack}`] ? `hero-${this.pack}` : 'hero', n, alt: `${this.s.business.name}`, cls, eager: true, sizes: '100vw' }); }

  price(i: Item) { return i.price == null ? '' : `${num(i.price)} TL${i.unit ? `<small>${esc(i.unit)}</small>` : ''}`; }
  link(i: Item) { return this.caps.details ? this.u(`${this.catalogSlug}/${i.id}`) : this.wa(`Merhaba, "${i.title}" hakkında bilgi almak istiyorum.`) || this.u('iletisim'); }
  attr(i: Item, k: string) { return i.attrs.find((x) => x.k === k)?.v; }
  btn(href: string, label: string, cls = '') { return `<a class="btn ${cls}" href="${esc(href)}"${href.startsWith('https://wa.me') ? ' target="_blank" rel="noopener"' : ''}>${esc(label)}${I.arrow}</a>`; }
  head(title: string, text = '', right = '') { return `<header class="sh"><h2 data-r>${esc(title)}</h2>${text ? `<p data-r>${esc(text)}</p>` : ''}${right}</header>`; }
  /** Başlığın son sözcük grubunu, italiği olan yazı tiplerinde vurgular. */
  title(t: string) { const f = FONTS[this.s.design.fonts]; if (!f.italicAccent || this.pack === 'baslangic') return esc(t); const w = t.split(' '), k = Math.max(1, Math.floor(w.length / 2)); return `${esc(w.slice(0, -k).join(' '))} <em>${esc(w.slice(-k).join(' '))}</em>`; }

  // ── Bölümler ──
  section(x: Section, page: Page, idx: number): string {
    const f = (this as unknown as Record<string, (x: Section, p: Page, i: number) => string>)[`s_${x.type}`];
    return f ? f.call(this, x, page, idx) : '';
  }
  s_hero() {
    const { copy: k, design: d, business: b } = this.s, cta = `<div class="acts">${this.btn(this.action, this.actionLabel)}<a class="ln" href="${this.u(this.catalogSlug)}">${esc(this.s.labels.catalog)}</a></div>`;
    const hp = this.s.heroImage.image ? undefined : this.photo(`hero-${this.pack}`, 0), h = `<h1>${this.title(k.heroTitle)}</h1>`, p = `<p class="lead">${esc(k.heroText)}</p>`;
    const cars = d.hero === 'studyo' && !this.s.heroImage.image ? this.studio() : [];
    if (cars.length) {
      const n = { baslangic: 1, kurumsal: 4, premium: 4 }[this.pack], off = this.s.sector === 'oto_galeri' ? { baslangic: 0, kurumsal: 2, premium: 1 }[this.pack] % cars.length : this.pack === 'premium' && ['kafe', 'magaza'].includes(this.s.sector) ? 2 : 0, l = [...cars.slice(off), ...cars.slice(0, off)].slice(0, n), at = (i: Item, m: number) => i.attrs.slice(0, m);
      const scenes = this.pack === 'baslangic' && hp?.cut ? `<div class="sc on" data-sc>${this.heroImg()}</div>` : l.map((i, x) => `<div class="sc${x ? '' : ' on'}" data-sc>${this.itemImg(i, '', { eager: !x, sizes: '(max-width:800px) 110vw, 70vw' })}</div>`).join('');
      const cap = (i: Item) => `<h2>${esc(i.title)}</h2><p>${at(i, 3).map((a) => esc(a.v)).join('<i></i>')}</p>`;
      const extra = this.pack === 'kurumsal' ? `<div class="kun" data-pick-scene><div class="kt">${l.map((i, x) => `<div class="kc${x ? '' : ' on'}" data-cap>${cap(i)}<span class="pr">${this.price(i)}</span> <a class="ln" href="${esc(this.link(i))}">İncele</a></div>`).join('')}</div><div class="ks" role="group" aria-label="${esc(this.s.labels.item)} seçin">${l.map((i, x) => `<button type="button" aria-pressed="${!x}" style="--sc:${this.photoOf(i)?.scene ?? 'var(--ac)'}">${esc(i.title)}</button>`).join('')}</div></div>`
        : this.pack === 'premium' ? l.map((i) => `<div class="bol" data-cap><h2>${esc(i.title)}</h2><p>${esc(i.summary)}</p><dl>${at(i, 4).map((a) => `<div><dt>${esc(a.k)}</dt><dd>${esc(a.v)}</dd></div>`).join('')}</dl><div class="acts"><span class="pr">${this.price(i)}</span><a class="ln" href="${esc(this.link(i))}">Ayrıntıları gör</a></div></div>`).join('') + `<div class="iz" aria-hidden="true">${l.map(() => '<b></b>').join('')}</div>` : '';
      return `<section class="hero h-std" data-studio style="--n:${l.length}"><div class="pin">${scenes}<div class="in">${h}${p}${cta}</div>${extra}</div></section>`;
    }
    if (d.hero === 'katman' && hp?.cut) return `<section class="hero h-kat"><div class="ph sahne zmn" style="--sc:${hp.scene}"></div>${h}<div class="on">${this.heroImg()}</div><div class="in">${p}${cta}</div></section>`;
    switch (d.hero === 'katman' || d.hero === 'studyo' ? 'fullbleed' : d.hero) {
      case 'fullbleed': return `<section class="hero h-full on-img">${this.heroImg()}<div class="in">${h}${p}${cta}</div></section>`;
      case 'card': return `<section class="hero h-card">${this.heroImg()}<div class="in">${h}${p}${cta}</div></section>`;
      case 'editorial': return `<section class="hero h-edit">${h}<div class="row">${p}${cta}</div>${this.heroImg()}</section>`;
      case 'poster': return `<section class="hero h-post"><div class="top">${h}</div>${this.heroImg()}<div class="bot">${p}${cta}</div></section>`;
      case 'mosaic': return `<section class="hero h-mos"><div class="in">${h}${p}${cta}</div>${this.heroImg('m1')}${this.items.slice(0, 2).map((i, n) => this.itemImg(i, `m${n + 2}`, { eager: true })).join('')}</section>`;
      case 'index': return `<section class="hero h-idx"><div class="in">${h}${p}${cta}</div><ol class="idx">${this.items.slice(0, 6).map((i) => `<li><a href="${esc(this.link(i))}"><span>${esc(i.title)}</span><small>${esc(i.category)}</small></a></li>`).join('')}</ol>${this.heroImg()}</section>`;
      case 'arch': return `<section class="hero h-arch">${h}${this.heroImg()}<div class="in">${p}${cta}</div></section>`;
      case 'stage': return `<section class="hero h-stage on-img" data-stage><div class="pin">${this.heroImg()}<div class="in">${h}${p}${cta}</div></div></section>`;
      case 'kinetic': return `<section class="hero h-kin"><h1 class="vh">${esc(k.heroTitle)}</h1><div class="run" aria-hidden="true"><div>${Array(4).fill(`<span>${esc(k.heroTitle)}</span>`).join('')}</div></div>${this.heroImg()}<div class="in">${p}${cta}</div></section>`;
      case 'finder': return `<section class="hero h-find on-img">${this.heroImg()}<div class="in">${h}${p}</div>${this.finder()}</section>`;
      default: return `<section class="hero h-split"><div class="in">${h}${p}${cta}${b.phone ? `<a class="tel" href="tel:+${normalizePhone(b.phone) ?? ''}">${esc(b.phone)}</a>` : ''}</div>${this.heroImg()}</section>`;
    }
  }
  finder() {
    const pk = PACKS[this.s.sector];
    if (pk.mode === 'stay' && this.bookingSlug) return `<form class="find" action="${this.u(this.bookingSlug)}" method="get"><label>Giriş<input type="date" name="giris"></label><label>Çıkış<input type="date" name="cikis"></label><button class="btn">Müsaitlik gör${I.arrow}</button></form>`;
    return `<form class="find" action="${this.u(this.catalogSlug)}" method="get" data-find>${this.selects()}<button class="btn"><span data-count>${this.items.length}</span>&nbsp;${esc(this.s.labels.item.toLocaleLowerCase('tr'))} göster${I.arrow}</button></form><script type="application/json" data-find-data>${JSON.stringify(this.items.map((i) => ({ kategori: i.category, fiyat: i.price ?? '', a: JSON.stringify(Object.fromEntries(i.attrs.map((a) => [a.k, a.v]))) }))).replace(/</g, '\\u003c')}</script>`;
  }
  selects() {
    const cats = [...new Set(this.items.map((i) => i.category))], sel = (label: string, name: string, vals: string[]) => vals.length > 1 ? `<label>${esc(label)}<select name="${esc(name)}"><option value="">Tümü</option>${vals.map((v) => `<option>${esc(v)}</option>`).join('')}</select></label>` : '';
    const prices = this.items.map((i) => i.price ?? 0).filter(Boolean).sort((a, b) => a - b);
    const steps = prices.length > 3 ? [...new Set([0.25, 0.5, 0.75].map((q) => { const v = prices[Math.floor(q * (prices.length - 1))], m = 10 ** Math.max(1, Math.floor(Math.log10(v)) - 1) * 5; return Math.ceil(v / m) * m; }))] : [];
    return sel(PACKS[this.s.sector].filters.includes('Tür') ? 'İlan' : 'Tür', 'kategori', cats) + PACKS[this.s.sector].filters.map((k) => sel(k, k, [...new Set(this.items.map((i) => this.attr(i, k)).filter((v): v is string => !!v && v !== '—'))])).join('')
      + (steps.length ? `<label>En yüksek fiyat<select name="enfazla"><option value="">Fark etmez</option>${steps.map((v) => `<option value="${v}">${num(v)} TL</option>`).join('')}</select></label>` : '');
  }
  s_catalog(x: Section, page: Page) {
    const full = page.slug === this.catalogSlug, d = this.s.design, list = full ? this.items : this.items.slice(0, x.limit ?? 6), v = d.catalog;
    const filters = full && this.caps.filters && this.items.length > 3;
    const body = v === 'menu' ? this.menu(list) : `<div class="cat c-${v}" data-list>${list.map((i, n) => this.card(i, v, n)).join('')}</div>`;
    const priced = list.some((i) => i.price != null && i.sample);
    return `<section class="sec catalog ${full ? 'full' : ''}" id="liste">${full ? '' : this.head(x.title || this.s.copy.catalogTitle, x.text || this.s.copy.catalogText)}
${filters ? `<form class="filters" data-filter>${this.selects()}<label>Sırala<select name="sirala"><option value="">Önerilen</option><option value="artan">Fiyat: artan</option><option value="azalan">Fiyat: azalan</option></select></label><output data-count-text aria-live="polite">${this.items.length} sonuç</output><button type="reset" class="ln">Temizle</button></form>` : ''}
${body}<p class="none" data-none hidden>Bu ölçütlere uyan sonuç yok. Filtreyi genişletmeyi deneyin.</p>
${full ? '' : `<div class="more">${this.btn(this.u(this.catalogSlug), `${this.s.labels.catalog}: tümünü gör`, 'ghost')}</div>`}${priced && this.c.mode !== 'yayin' ? '<p class="fine">Listedeki ürün ve fiyatlar örnektir.</p>' : ''}</section>`;
  }
  data(i: Item) { return `data-id="${i.id}" data-kategori="${esc(i.category)}" data-fiyat="${i.price ?? ''}" data-a="${esc(JSON.stringify(Object.fromEntries(i.attrs.map((a) => [a.k, a.v]))))}"`; }
  card(i: Item, v: string, n: number) {
    const sold = i.status === 'satildi' ? '<b class="sold">Satıldı</b>' : '', pr = this.price(i), q = (l: number) => i.attrs.slice(0, l);
    const tools = this.caps.tools && i.status === 'aktif' ? `<div class="ct"><button type="button" data-cmp="${i.id}" aria-pressed="false">${I.plus}<span>Karşılaştır</span></button><button type="button" data-fav="${i.id}" aria-pressed="false" aria-label="${esc(i.title)} favorilere ekle">${I.heart}</button></div>` : '';
    const t = `<h3><a href="${esc(this.link(i))}"${this.caps.details ? '' : ' target="_blank" rel="noopener"'}>${esc(i.title)}</a></h3>`;
    const at = (l: number) => q(l).length ? `<dl>${q(l).map((a) => `<div><dt>${esc(a.k)}</dt><dd>${esc(a.v)}</dd></div>`).join('')}</dl>` : '';
    if (v === 'rows') return `<article class="it" ${this.data(i)}>${this.itemImg(i, '', { sizes: '12rem' })}${t}<p>${esc(i.summary)}</p><span class="pr">${pr}</span></article>`;
    if (v === 'accordion') return `<details class="it" ${this.data(i)} name="acc"${n === 0 ? ' open' : ''}><summary><span>${esc(i.title)}</span><span class="pr">${pr}</span></summary><div>${this.itemImg(i)}<div><p>${esc(i.summary)}</p>${at(4)}<a class="ln" href="${esc(this.link(i))}">Ayrıntılar</a></div></div></details>`;
    return `<article class="it" ${this.data(i)} data-r>${this.itemImg(i, '', { sizes: '(max-width:700px) 100vw, (max-width:1100px) 50vw, 40vw' })}${sold}<div class="bd">${t}<p>${esc(i.summary)}</p>${v === 'spec' ? at(5) : v === 'cards' && this.s.sector === 'oto_galeri' ? `<p class="qs">${q(4).map((a) => esc(a.v)).join('<i></i>')}</p>` : v === 'cards' ? '' : at(3)}<div class="ft"><span class="pr">${pr}</span>${tools}</div></div></article>`;
  }
  menu(list: Item[]) { return `<div class="cat c-menu" data-list>${[...new Set(list.map((i) => i.category))].map((c) => `<div class="mg"><h3>${esc(c)}</h3>${list.filter((i) => i.category === c).map((i) => `<article class="it" ${this.data(i)}>${this.itemImg(i, '', { sizes: '7rem' })}<div class="mt"><div class="l1"><a href="${esc(this.link(i))}">${esc(i.title)}</a><i></i><span class="pr">${this.price(i)}</span></div><p>${esc(i.summary)}</p></div></article>`).join('')}</div>`).join('')}</div>`; }
  s_featured() {
    const i = this.studio().find((x, n) => this.s.sector === 'oto_galeri' || (this.photoOf(x)?.file !== this.photo(`hero-${this.pack}`, 0)?.file && (n > 0 || this.s.design.hero !== 'studyo'))) ?? this.items.find((x) => x.status === 'aktif' && x.attrs.length > 2) ?? this.items[0]; if (!i) return '';
    const alt = this.pack === 'premium' ? this.items.filter((x) => x.status === 'aktif').sort((a, b) => (b.price ?? 0) - (a.price ?? 0))[0] ?? i : i;
    return `<section class="sec feat">${this.itemImg(alt, '', { sizes: '100vw' })}<div class="fb" data-r><h2>${esc(alt.title)}</h2><p>${esc(alt.summary)}</p><dl>${alt.attrs.slice(0, 5).map((a) => `<div><dt>${esc(a.k)}</dt><dd>${esc(a.v)}</dd></div>`).join('')}</dl><div class="ft"><span class="pr">${this.price(alt)}</span>${this.btn(this.link(alt), `${this.s.labels.item} detayları`)}</div></div></section>`;
  }
  s_services(x: Section) { const v = this.s.design.services, l = this.s.services; if (!l.length) return '';
    if (v === 'ticker') return `<section class="sec sv v-ticker">${this.head(x.title || this.s.copy.servicesTitle)}<div class="tk">${l.map((p) => `<div data-r><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div>`).join('')}</div></section>`;
    return `<section class="sec sv v-${v} fz">${this.back(2)}${this.head(x.title || this.s.copy.servicesTitle)}<div class="sg">${l.map((p) => `<div data-r><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div>`).join('')}</div></section>`; }
  s_manifesto(x: Section) { return `<section class="sec man${this.pack === 'premium' ? ' fz' : ''}">${this.pack === 'premium' ? this.back(0) : ''}<p data-words>${esc(x.text || this.s.copy.manifesto)}</p></section>`; }
  s_about(_: Section, page: Page) { const k = this.s.copy, v = this.s.design.about, H = page.slug ? 'h1' : 'h2', im = this.img({ kind: 'hakkimizda', alt: k.aboutTitle });
    return `<section class="sec ab a-${v}"><div class="tx" data-r><${H}>${this.title(k.aboutTitle)}</${H}><p>${nl(k.aboutText)}</p>${page.slug ? '' : `<a class="ln" href="${this.u('hakkimizda')}">Hakkımızda</a>`}</div>${v === 'columns' && !page.slug ? '' : im}</section>`; }
  s_steps(x: Section) { return `<section class="sec st">${this.head(x.title || this.s.copy.stepsTitle)}<ol>${this.s.steps.map((p) => `<li data-r><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('')}</ol></section>`; }
  s_gallery(x: Section) { const g = this.s.gallery.slice(0, x.limit ? ({ bento: 4, masonry: 6, grid: 6 } as Record<string, number>)[this.s.design.gallery] ?? x.limit : 24); return `<section class="sec ga g-${this.s.design.gallery}"><div class="gg" data-gallery>${g.map((p, n) => { const cap = p.caption || `Galeri görseli ${n + 1}`; const f = this.img({ image: p.image, credit: p.credit, kind: p.art, n: g.slice(0, n).filter((q) => q.art === p.art).length, alt: cap }); return f.includes('empty') ? f : `<button type="button" data-zoom aria-label="${esc(cap)} — büyüt">${f}</button>`; }).join('')}</div></section>`; }
  s_faq(_: Section, page: Page) { if (!this.s.faq.length) return ''; const H = page.slug === 'sss' ? 'h1' : 'h2'; return `<section class="sec fq"><${H}>Sık sorulanlar</${H}><div>${this.s.faq.map((p) => `<details><summary>${esc(p.title)}</summary><p>${esc(p.text)}</p></details>`).join('')}</div></section>`; }
  s_rating() { const b = this.s.business; return b.rating && b.ratingCount ? `<section class="sec rt"><strong>${num(b.rating)}</strong><p>Google Haritalar'da ${num(b.ratingCount)} değerlendirme</p>${b.mapsUrl ? `<a class="ln" href="${esc(b.mapsUrl)}" target="_blank" rel="noopener">Google'da gör</a>` : ''}</section>` : ''; }
  s_marquee() { const w = PACKS[this.s.sector].marquee; return `<div class="mq" aria-hidden="true"><div>${[...w, ...w, ...w, ...w].map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>`; }
  s_text(x: Section) { return `<section class="sec head"><h1>${this.title(x.title)}</h1>${x.text ? `<p class="lead">${nl(x.text)}</p>` : ''}</section>`; }
  s_cta() { const k = this.s.copy, w = this.wa('Merhaba, web sitenizden ulaşıyorum.'); return `<section class="sec ct-${this.s.design.cta} ctab${this.s.design.cta === 'big' ? '' : ' fz'}">${this.s.design.cta === 'big' ? '' : this.back(5)}<h2 data-r>${this.title(k.ctaTitle)}</h2><div data-r><p>${esc(k.ctaText)}</p><div class="acts">${w ? this.btn(w, 'WhatsApp’tan yazın') : ''}<a class="ln" href="${this.action}">${esc(this.actionLabel)}</a></div></div></section>`; }
  hours() { return `<dl class="hr">${[1, 2, 3, 4, 5, 6, 0].map((d) => this.s.hours.find((h) => h.day === d)!).map((h) => `<div data-day="${h.day}"><dt>${DAYS[h.day]}</dt><dd>${h.closed ? 'Kapalı' : h.open === '00:00' && h.close >= '23:59' ? '24 saat' : `${h.open} – ${h.close}`}</dd></div>`).join('')}</dl>${this.s.hoursSample && this.c.mode !== 'yayin' ? '<p class="fine">Çalışma saatleri örnektir.</p>' : ''}`; }
  map() { const b = this.s.business, q = b.lat != null && b.lng != null ? `${b.lat},${b.lng}` : b.address; const src = `https://www.google.com/maps?q=${encodeURIComponent(q)}&hl=tr&z=15&output=embed`;
    if (this.c.mode === 'statik') return '';
    return q ? `<div class="map fz">${this.img({ kind: this.photo('iletisim', 0) ? 'iletisim' : 'hakkimizda', alt: '', cls: 'zem' })}<button type="button" class="btn ghost" data-map="${esc(src)}">Haritayı göster</button><noscript><iframe src="${esc(src)}" title="Google Haritalar"></iframe></noscript></div>` : ''; }
  contactLines() { const b = this.s.business, t = normalizePhone(b.phone); return `<address>${b.address ? `<p>${esc(b.address)}</p>` : ''}${b.phone ? `<p><a href="tel:+${t ?? ''}">${esc(b.phone)}</a></p>` : ''}${b.email ? `<p><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></p>` : ''}<p>${b.mapsUrl || b.address ? `<a class="ln" target="_blank" rel="noopener" href="${esc(/^https:\/\//.test(b.mapsUrl) ? b.mapsUrl : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`)}">Yol tarifi al</a>` : ''}</p></address>`; }
  s_location() { return `<section class="sec lo"><div><h2>${esc(this.s.business.city)} içinde bizi bulun</h2>${this.contactLines()}</div><div>${this.hours()}</div>${this.map()}</section>`; }
  form(kind: 'iletisim' | 'teklif', fields: string, submit: string) {
    return `<form class="fm" method="post" action="${this.c.mode === 'statik' ? '#' : `${this.c.base}/_form`}" data-form><input type="hidden" name="tur" value="${kind}"><label class="hp" aria-hidden="true">Boş bırakın<input name="web" tabindex="-1" autocomplete="off"></label>
<label>Ad soyad<input name="ad" required maxlength="100" autocomplete="name"></label><label>Telefon<input name="telefon" type="tel" required maxlength="30" autocomplete="tel" inputmode="tel"></label>${fields}<button class="btn" type="submit">${esc(submit)}${I.arrow}</button><p class="fine">Bilgileriniz yalnızca talebinize dönüş yapmak için kullanılır.</p><p class="msg" role="status" data-msg></p></form>`; }
  s_contact() { return `<section class="sec head"><h1>${this.title('Bize ulaşın')}</h1></section><section class="sec co"><div>${this.contactLines()}${this.hours()}</div>${this.form('iletisim', `<label class="w">Mesajınız<textarea name="mesaj" rows="5" required maxlength="1500"></textarea></label>`, 'Mesajı gönder')}${this.map()}</section>`; }
  s_quote() { const it = this.items.filter((i) => i.status === 'aktif'); return `<section class="sec head"><h1>${this.title('Teklif isteyin')}</h1><p class="lead">İhtiyacınızı seçin, size net bir dönüş yapalım.</p></section><section class="sec co">${this.form('teklif', `<label class="w">İlgilendiğiniz ${esc(this.s.labels.item.toLocaleLowerCase('tr'))}<select name="konu"><option value="">Genel talep</option>${it.map((i) => `<option value="${i.id}">${esc(i.title)}</option>`).join('')}</select></label><label class="w">Notunuz<textarea name="mesaj" rows="4" maxlength="1500"></textarea></label>`, 'Teklif iste')}<div><h2>${esc(this.s.copy.stepsTitle)}</h2><ol class="mini">${this.s.steps.map((p) => `<li><b>${esc(p.title)}</b> ${esc(p.text)}</li>`).join('')}</ol></div></section>`; }
  s_booking(_: Section, page: Page) {
    const b = this.s.booking, H = page.slug ? 'h1' : 'h2', items = this.items.filter((i) => i.status === 'aktif'), stat = this.c.mode === 'statik';
    const pick = b.mode === 'table' ? `<label>Kişi sayısı<select name="kisi">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option${n === 2 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : `<label>${esc(this.s.labels.item)}<select name="konu" required>${items.map((i) => `<option value="${i.id}">${esc(i.title)}</option>`).join('')}</select></label>`;
    return `<section class="sec bk"><div class="bi"><${H}>${esc(this.s.labels.booking)}</${H}><p>${b.mode === 'stay' ? 'Tarihlerinizi seçin, müsait odaları görün.' : 'Gün seçin, boş saatler anında görünsün.'} Talebiniz işletme tarafından onaylanır.</p></div>
<form class="bf" method="post" action="${stat ? '#' : `${this.c.base}/_randevu`}" data-book="${stat ? '' : this.c.base}" data-mode="${b.mode}">${pick}${b.mode === 'stay' ? `<label>Giriş<input type="date" name="tarih" required></label><label>Çıkış<input type="date" name="cikis" required></label><p class="msg w" data-avail></p>` : `<fieldset class="w"><legend>Gün</legend><div class="days" data-days></div></fieldset><fieldset class="w"><legend>Saat</legend><div class="slots" data-slots><p class="fine">Önce gün seçin.</p></div></fieldset>`}
<label class="hp" aria-hidden="true">Boş bırakın<input name="web" tabindex="-1" autocomplete="off"></label><label>Ad soyad<input name="ad" required maxlength="100" autocomplete="name"></label><label>Telefon<input name="telefon" type="tel" required maxlength="30" autocomplete="tel"></label><button class="btn w" type="submit">${b.mode === 'slot' ? 'Randevu talebi' : 'Rezervasyon talebi'} gönder${I.arrow}</button><p class="msg w" role="status" data-msg></p></form></section>`;
  }
  s_tools(_: Section, page: Page) {
    const s = this.s.sector, loan = ['oto_galeri', 'emlak'].includes(s), its = this.items.filter((i) => i.status === 'aktif'), list = its.map((i, n) => ({ id: i.id, t: i.title, p: i.price, u: i.unit, a: i.attrs, h: this.link(i), im: (this.itemImg(i).match(/<img[^>]*srcset="([^ "]+)/) ?? this.itemImg(i).match(/<img src="([^"]+)/))?.[1] ?? '', n }));
    const inner = page.slug ? `<div class="cmp" data-compare><h2>Karşılaştırma</h2><p class="fine" data-cmp-empty>Listeden en fazla üç ${esc(this.s.labels.item.toLocaleLowerCase('tr'))} seçin; ayrıntıları burada yan yana görünür.</p><div class="pick" data-pick></div><div class="tb" data-table></div></div>` : '';
    const first = its.find((i) => (i.price ?? 0) > 0)?.price ?? 1000000;
    const calc = loan ? `<div class="loan" data-loan><h2>Aylık ödemeyi hesaplayın</h2><div class="lf"><label>Fiyat (TL)<input name="f" inputmode="numeric" value="${num(first)}"></label><label>Peşinat <output data-o="p"></output><input name="p" type="range" min="0" max="80" step="5" value="40"></label><label>Vade <output data-o="v"></output><input name="v" type="range" min="6" max="${s === 'emlak' ? 120 : 48}" step="6" value="24"></label><label>Aylık faiz (%)<input name="o" inputmode="decimal" placeholder="Bankanızın oranı, örn. 3,5"></label></div><div class="lr" aria-live="polite"><p>Aylık taksit</p><strong data-o="t">—</strong><p data-o="d">Bankanızın verdiği aylık faiz oranını yazın.</p><p class="fine">Vergi, masraf ve sigorta dahil değildir. Kredi koşullarını bankanız belirler.</p></div></div>` : `<div class="rfq" data-rfq><h2>Listenizi hazırlayın</h2><p>İlgilendiklerinizi işaretleyin, tek mesajla iletin.</p><div class="rl">${its.map((i) => `<label><input type="checkbox" value="${esc(i.title)}"> ${esc(i.title)}</label>`).join('')}</div><a class="btn" target="_blank" rel="noopener" data-wa="${esc(this.wa(''))}" href="${esc(this.wa('Merhaba, bilgi almak istiyorum.') || this.u('iletisim'))}">Listeyi WhatsApp’tan gönder${I.arrow}</a></div>`;
    return `<section class="sec tl">${inner}${calc}</section><script type="application/json" id="veri">${JSON.stringify(list).replace(/</g, '\\u003c')}</script>`;
  }

  detail(i: Item) {
    const w = this.wa(`Merhaba, "${i.title}" hakkında bilgi almak istiyorum.`), more = this.items.filter((x) => x.id !== i.id && x.status === 'aktif').sort((a, b) => Number(b.category === i.category) - Number(a.category === i.category)).slice(0, 3);
    const bk = this.bookingSlug && this.s.booking.mode !== 'table' ? this.btn(`${this.u(this.bookingSlug)}?konu=${i.id}`, this.s.labels.booking) : w ? this.btn(w, this.s.labels.action) : '';
    const body = `<nav class="crumb" aria-label="Sayfa yolu"><a href="${this.u(this.catalogSlug)}">${esc(this.s.labels.catalog)}</a> / ${esc(i.title)}</nav><article class="sec dt">${this.itemImg(i, 'dti', { eager: true, sizes: '70vw' })}<div class="dx"><h1>${esc(i.title)}</h1><p class="lead">${esc(i.summary)}</p>${i.status === 'satildi' ? '<b class="sold">Satıldı</b>' : ''}<p class="pr big">${this.price(i)}</p>${i.attrs.length ? `<dl class="full">${i.attrs.map((a) => `<div><dt>${esc(a.k)}</dt><dd>${esc(a.v)}</dd></div>`).join('')}</dl>` : ''}${i.detail ? `<p>${nl(i.detail)}</p>` : ''}<div class="acts">${bk}${w && this.bookingSlug ? `<a class="ln" href="${esc(w)}" target="_blank" rel="noopener">${esc(this.s.labels.action)}</a>` : this.has('teklif') ? `<a class="ln" href="${this.u('teklif')}?konu=${i.id}">Teklif iste</a>` : ''}</div>${i.sample && this.c.mode !== 'yayin' ? '<p class="fine">Bu kayıt örnektir.</p>' : ''}</div></article>${more.length ? `<section class="sec catalog">${this.head('Bunlara da bakın')}<div class="cat c-cards">${more.map((x, n) => this.card(x, 'cards', n)).join('')}</div></section>` : ''}`;
    return this.shell(i.title, i.summary, body, this.catalogSlug, false, i);
  }
  page(p: Page) { return this.shell(p.slug ? p.title : '', p.slug ? `${p.description} ${this.s.business.name}, ${this.s.business.city}.`.trim() : this.s.copy.seo, p.sections.map((x, n) => this.section(x, p, n)).join('\n'), p.slug); }

  theme() {
    const { palette: p, fonts, radius } = this.s.design, f = FONTS[fonts], dk = isDark(p.bg), ac = contrast(p.accent, p.bg) < 1.5 ? readable(p.accent, p.bg, 3) : p.accent;
    const face = (id: string, italic = false) => { const x = FACES[id]; return ['latin', 'latin-ext'].map((s) => `@font-face{font-family:'${x.family}';font-style:${italic ? 'italic' : 'normal'};font-weight:${x.weight};font-display:swap;src:url(${this.a(`font/${(italic ? x.italic! : x.file).replace('%s', s)}.woff2`)}) format('woff2');unicode-range:${s === 'latin' ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+20AC,U+2122' : 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0'}}`).join(''); };
    const faces = face(fonts) + (f.body !== fonts ? face(f.body) : '') + (f.italicAccent && this.pack !== 'baslangic' && FACES[fonts].italic ? face(fonts, true) : '');
    return `${faces}:root{--bg:${p.bg};--ink:${p.ink};--ac:${ac};--ai:${inkOn(ac)};--at:${readable(p.accent, p.bg)};--ad:${readable(p.accent, p.deep)};--se:${p.second};--dp:${p.deep};--di:${isDark(p.deep) ? mix('#ffffff', p.second, 0.1) : p.ink};--sf:${dk ? mix(p.bg, '#ffffff', 0.07) : mix(p.bg, '#ffffff', 0.6)};--tn:${dk ? mix(p.bg, '#ffffff', 0.12) : mix(p.bg, p.ink, 0.07)};--mu:${readable(mix(p.ink, p.bg, 0.35), p.bg)};--ln:${mix(p.bg, p.ink, dk ? 0.22 : 0.18)};--r:${radius}px;--fh:'${FACES[fonts].family}',serif;--fb:'${FACES[f.body].family}',sans-serif;--hw:${f.w};--hl:${f.ls};--hh:${f.lh};--hs:${f.scale};--hu:${f.upper ? 'uppercase' : 'none'}}`;
  }
  shell(title: string, desc: string, body: string, slug: string, nf = false, item?: Item) {
    const { business: b, design: d } = this.s, live = this.c.mode === 'yayin', full = title ? `${title} — ${b.name}` : `${b.name} — ${this.s.labels.catalog}, ${b.city}`;
    const nav = this.s.pages.filter((p) => p.nav), w = this.wa('Merhaba, web sitenizden ulaşıyorum.'), url = `${this.c.origin}${this.c.base}${slug ? '/' + slug : ''}${item ? '/' + item.id : ''}`;
    const ld = this.caps.seo === 'gelismis' ? { '@context': 'https://schema.org', '@type': ({ oto_galeri: 'AutoDealer', oto_servis: 'AutoRepair', restoran: 'Restaurant', kafe: 'CafeOrCoffeeShop', berber: 'BarberShop', kuafor: 'HairSalon', guzellik: 'BeautySalon', emlak: 'RealEstateAgent', dis_klinigi: 'Dentist', spor_salonu: 'ExerciseGym', mobilya: 'FurnitureStore', insaat: 'GeneralContractor', otel: 'Hotel', magaza: 'Store' } as Record<string, string>)[this.s.sector] ?? 'LocalBusiness', name: b.name, telephone: b.phone || undefined, address: b.address || undefined, url: this.c.origin + this.c.base, geo: b.lat != null ? { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lng } : undefined, openingHoursSpecification: this.s.hoursSample ? undefined : this.s.hours.filter((h) => !h.closed).map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][h.day], opens: h.open, closes: h.close })) } : null;
    const main = body; // görsel kredileri gövde üretilirken toplanır
    const cr = [...this.credits].filter(([c]) => c);
    return `<!doctype html><html lang="tr" data-site="${esc(this.c.base || `site-${this.pack}`)}" data-pack="${this.pack}" data-motion="${this.caps.motion}" data-nav="${d.nav}" data-dir="${esc(d.direction)}"${isDark(d.palette.bg) ? ' data-dark' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(full)}</title><meta name="description" content="${esc(desc.slice(0, 160))}">${live && !nf ? `<link rel="canonical" href="${esc(url)}">` : '<meta name="robots" content="noindex,nofollow,noarchive">'}${this.caps.seo === 'gelismis' ? `<meta property="og:type" content="website"><meta property="og:locale" content="tr_TR"><meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc.slice(0, 200))}"><meta property="og:url" content="${esc(url)}">` : ''}<meta name="theme-color" content="${d.palette.bg}"><style>${this.theme()}</style><link rel="stylesheet" href="${this.a('site.css')}"><script src="${this.a('site.js')}" defer></script>${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body class="mo-${d.motif}${slug ? ' inner' : ' home'} hero-${d.hero}${['studyo', 'katman', 'fullbleed', 'stage', 'finder', 'editorial'].includes(d.hero) ? ' ust-saydam' : ''}"><a class="skip" href="#icerik">İçeriğe geç</a>
<header class="hd"><a class="lg" href="${this.u()}">${esc(b.name)}</a><button class="mb" type="button" aria-expanded="false" aria-controls="menu">Menü</button><nav id="menu" aria-label="Ana menü">${nav.map((p) => `<a href="${this.u(p.slug)}"${p.slug === slug ? ' aria-current="page"' : ''}>${esc(p.title)}</a>`).join('')}</nav>${w ? `<a class="hc" href="${esc(w)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</header>
<main id="icerik">${main}</main>
<footer class="ft0"><div class="f1"><p class="fn">${esc(b.name)}</p><nav aria-label="Alt menü">${this.s.pages.map((p) => `<a href="${this.u(p.slug)}">${esc(p.title)}</a>`).join('')}</nav><div>${b.phone ? `<a href="tel:+${normalizePhone(b.phone) ?? ''}">${esc(b.phone)}</a>` : ''}${/^https:\/\//.test(b.instagram) ? `<a href="${esc(b.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}${this.caps.panel && this.c.mode !== 'statik' ? `<a href="${this.c.base}/yonetim" rel="nofollow">Yönetim paneli</a>` : ''}</div></div>${cr.length ? `<details class="cr"><summary>Fotoğraf kaynakları</summary><p>${cr.map(([c, s]) => (/^https:\/\//.test(s) ? `<a href="${esc(s)}" target="_blank" rel="noopener">${esc(c)}</a>` : esc(c))).join(' · ')}</p></details>` : ''}</footer>
${w ? `<a class="wa" href="${esc(w)}" target="_blank" rel="noopener" aria-label="WhatsApp’tan yazın">${I.wa}</a>` : ''}${this.caps.tools ? `<div class="tray" data-tray hidden><span></span><a class="btn" href="${this.u('hesapla-karsilastir')}">Karşılaştır${I.arrow}</a><button type="button" class="ln">Temizle</button></div>` : ''}
${live ? '' : `<aside class="dm">${esc(this.c.notice ?? 'Tasarım demosu · Ürün, fiyat ve fotoğraflar örnektir')}</aside>`}</body></html>`;
  }
}

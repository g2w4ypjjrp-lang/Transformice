(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
  const tl = (n) => new Intl.NumberFormat('tr-TR').format(Math.round(n)) + ' TL', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  const store = (k, v) => { try { const key = root.dataset.site + ':' + k; if (v === undefined) return JSON.parse(localStorage.getItem(key) || '[]'); localStorage.setItem(key, JSON.stringify(v)); } catch { return []; } };
  // Menü
  const mb = $('.mb'), menu = $('#menu');
  mb?.addEventListener('click', () => { const o = menu.classList.toggle('open'); mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Kapat' : 'Menü'; });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu?.classList.contains('open')) mb.click(); });
  // Görünürken beliren bölümler
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-r]').forEach((e) => io.observe(e));
  // Stüdyo açılışı: Kurumsal'da araç seçimi, Premium'da kaydırmayla ilerleyen sahneler
  const hd = $('.hd'); addEventListener('scroll', () => { hd?.classList.toggle('kay', scrollY > 40); $('.wa')?.classList.toggle('gor', scrollY > innerHeight * 0.6); }, { passive: true });
  const std = $('[data-studio]');
  if (std) {
    const sc = $$('[data-sc]', std), cap = $$('[data-cap]', std), one = (l, k) => l.forEach((e, i) => e.classList.toggle('on', i === k));
    const bs = $$('.ks button', std); let auto = 0; const go = (k) => { one(sc, k); one(cap, k); bs.forEach((b, i) => b.setAttribute('aria-pressed', i === k)); };
    bs.forEach((b, i) => b.addEventListener('click', () => { clearInterval(auto); go(i); }));
    if (bs.length && !calm) { let k = 0; auto = setInterval(() => { if (!document.hidden && scrollY < innerHeight) go(k = (k + 1) % bs.length); }, 6500); std.addEventListener('focusin', () => clearInterval(auto)); std.addEventListener('pointerdown', () => clearInterval(auto)); }
    if (root.dataset.pack === 'premium' && sc.length) {
      const intro = $('.in', std), iz = $$('.iz b', std), n = sc.length; let tick = false;
      const run = () => { tick = false; const t = Math.min(n, Math.max(0, -std.getBoundingClientRect().top / innerHeight)); // 0: açılış, 1..n: araçlar
        intro.classList.toggle('git', t > 0.35); const act = t < 0.55 ? -1 : Math.min(n - 1, Math.round(t) - 1); one(cap, act); one(iz, act);
        sc.forEach((e, i) => { const c = t - (i + 1), lo = i ? c : Math.max(0, c), a = Math.abs(lo) < 0.32 ? 1 : Math.max(0, 1 - (Math.abs(lo) - 0.32) / 0.18); e.style.opacity = a; e.style.visibility = a ? 'visible' : 'hidden'; e.style.setProperty('--q', calm ? 0 : (-Math.sign(lo) * Math.max(0, Math.abs(lo) - 0.18) * 1.1).toFixed(3)); e.style.setProperty('--s', Math.min(1, Math.max(0, 0.5 - c * (i ? 1 : 0.7))).toFixed(3)); }); };
      const ask = () => { if (!tick) { tick = true; requestAnimationFrame(run); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); run();
    }
  }
  // Kaydırmaya bağlı sahne ve kelime kelime açılan metin
  const stage = $('[data-stage]'), words = $$('[data-words]');
  if (!calm && root.dataset.motion !== 'standart') words.forEach((p) => { p.innerHTML = p.textContent.split(' ').map((w) => { const s = document.createElement('span'); s.textContent = w; return s.outerHTML; }).join(' '); });
  const onScroll = () => {
    if (stage) stage.style.setProperty('--k', calm ? 1 : Math.min(1, Math.max(0, -stage.getBoundingClientRect().top / (stage.offsetHeight - innerHeight) * 1.25)).toFixed(3));
    words.forEach((p) => { const r = p.getBoundingClientRect(), t = (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3), s = p.children; for (let i = 0; i < s.length; i++) s[i].style.setProperty('--o', Math.min(1, Math.max(0, t * s.length - i)).toFixed(2)); });
  };
  if (stage || words.length) { addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll(); }
  $$('.hr [data-day]').forEach((d) => d.classList.toggle('now', +d.dataset.day === new Date().getDay()));
  // Harita ancak istenince yüklenir (hız ve gizlilik)
  $$('[data-map]').forEach((b) => b.addEventListener('click', () => { const f = document.createElement('iframe'); f.src = b.dataset.map; f.title = 'Google Haritalar'; f.loading = 'lazy'; b.parentElement.classList.add('on'); b.replaceWith(f); }));
  // Filtre
  const match = (it, fd) => { const a = JSON.parse(it.dataset.a || '{}'); for (const [k, v] of fd) { if (!v || k === 'sirala') continue; if (k === 'kategori') { if (it.dataset.kategori !== v) return false; } else if (k === 'enfazla') { if (!it.dataset.fiyat || +it.dataset.fiyat > +v) return false; } else if (a[k] !== undefined ? a[k] !== v : true) return false; } return true; };
  const ff = $('[data-filter]'), list = $('[data-list]');
  if (ff && list) {
    const items = $$('.it', list), order = new Map(items.map((e, i) => [e, i]));
    const run = (push) => {
      const fd = new FormData(ff); let n = 0; items.forEach((e) => { e.hidden = !match(e, fd); if (!e.hidden) { n++; e.classList.add('on'); } }); $$('.mg', list).forEach((g) => { g.hidden = !$$('.it', g).some((e) => !e.hidden); });
      const s = fd.get('sirala'); if (!$('.mg', list)) [...items].sort((x, y) => s ? (s === 'artan' ? 1 : -1) * ((+x.dataset.fiyat || 0) - (+y.dataset.fiyat || 0)) : order.get(x) - order.get(y)).forEach((e) => list.append(e));
      $('[data-count-text]').textContent = n + ' sonuç'; $('[data-none]').hidden = n > 0;
      if (push) { const q = new URLSearchParams([...fd].filter(([, v]) => v)); history.replaceState(null, '', q.size ? '?' + q : location.pathname); }
    };
    new URLSearchParams(location.search).forEach((v, k) => { const e = ff.elements[k]; if (e) e.value = v; });
    ff.addEventListener('change', () => run(true)); ff.addEventListener('reset', () => setTimeout(() => run(true))); run(false);
  }
  const find = $('[data-find]'), veri = $('#veri') ? JSON.parse($('#veri').textContent) : [];
  if (find) { const cards = $('[data-find-data]'); const all = JSON.parse(cards?.textContent || '[]'); find.addEventListener('change', () => { const fd = new FormData(find); $('[data-count]', find).textContent = all.filter((x) => match({ dataset: x }, fd)).length; }); }
  // Favori ve karşılaştırma
  let cmp = store('cmp'), fav = store('fav'); const tray = $('[data-tray]');
  const paint = () => {
    $$('[data-cmp]').forEach((b) => { const o = cmp.includes(b.dataset.cmp); b.setAttribute('aria-pressed', o); $('span', b).textContent = o ? 'Seçildi' : 'Karşılaştır'; });
    $$('[data-fav]').forEach((b) => b.setAttribute('aria-pressed', fav.includes(b.dataset.fav)));
    if (tray) { tray.hidden = !cmp.length || !!$('[data-compare]'); $('span', tray).textContent = `${cmp.length} / 3 seçildi`; }
    table();
  };
  const toggle = (id) => { cmp = cmp.includes(id) ? cmp.filter((x) => x !== id) : [...cmp, id].slice(-3); store('cmp', cmp); paint(); };
  document.addEventListener('click', (e) => { const c = e.target.closest('[data-cmp],[data-pick] button'), f = e.target.closest('[data-fav]'); if (c) toggle(c.dataset.cmp || c.dataset.id); if (f) { const id = f.dataset.fav; fav = fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id]; store('fav', fav); paint(); } });
  tray?.querySelector('button').addEventListener('click', () => { cmp = []; store('cmp', cmp); paint(); });
  function table() {
    const box = $('[data-table]'); if (!box) return; cmp = cmp.filter((id) => veri.some((v) => v.id === id));
    $('[data-pick]').replaceChildren(...veri.map((v) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = v.id; b.textContent = v.t; b.setAttribute('aria-pressed', cmp.includes(v.id)); return b; }));
    const s = cmp.map((id) => veri.find((v) => v.id === id)); $('[data-cmp-empty]').hidden = s.length > 1; box.replaceChildren(); if (!s.length) return;
    const t = document.createElement('table'), el = (n, x) => { const e = document.createElement(n); if (x != null) e.textContent = x; return e; };
    const hr = el('tr'); hr.append(el('td')); s.forEach((v) => { const h = el('th'); if (v.im) { const i = el('img'); i.src = v.im; i.alt = ''; h.append(i); } const a = el('a', v.t); a.href = v.h; h.append(a); hr.append(h); }); const th = el('thead'); th.append(hr); const tb = el('tbody');
    const row = (k, vals, best) => { const r = el('tr'), h = el('th', k); h.scope = 'row'; r.append(h); vals.forEach((x, i) => { const d = el('td', x ?? '—'); if (i === best) d.className = 'best'; r.append(d); }); tb.append(r); };
    const p = s.map((v) => v.p ?? Infinity), lo = Math.min(...p); row('Fiyat', s.map((v) => v.p == null ? null : tl(v.p) + v.u), s.length > 1 && lo < Infinity ? p.indexOf(lo) : -1);
    [...new Set(s.flatMap((v) => v.a.map((a) => a.k)))].forEach((k) => row(k, s.map((v) => v.a.find((a) => a.k === k)?.v), -1)); t.append(th, tb); box.append(t);
  }
  paint();
  // Taksit hesabı (eşit taksit)
  const loan = $('[data-loan]');
  if (loan) { const g = (n) => $(`[name=${n}]`, loan), o = (n) => $(`[data-o=${n}]`, loan); const calc = () => { const f = +g('f').value.replace(/\D/g, ''), p = f * g('p').value / 100, n = +g('v').value, r = parseFloat(g('o').value.replace(',', '.')) / 100, a = f - p; o('p').textContent = `%${g('p').value} — ${tl(p)}`; o('v').textContent = n + ' ay'; if (!(r >= 0) || !a) { o('t').textContent = '—'; o('d').textContent = 'Bankanızın verdiği aylık faiz oranını yazın.'; return; } const t = r ? a * r / (1 - (1 + r) ** -n) : a / n; o('t').textContent = tl(t); o('d').textContent = `Kredi tutarı ${tl(a)}, toplam geri ödeme ${tl(t * n)}`; }; g('f').addEventListener('blur', () => { const v = +g('f').value.replace(/\D/g, ''); g('f').value = new Intl.NumberFormat('tr-TR').format(v); }); loan.addEventListener('input', calc); calc(); }
  const rfq = $('[data-rfq]'); rfq?.addEventListener('change', () => { const s = $$('input:checked', rfq).map((i) => '- ' + i.value).join('\n'), a = $('a', rfq); if (a.dataset.wa) a.href = a.dataset.wa.split('?')[0] + '?text=' + encodeURIComponent('Merhaba, şunlar hakkında bilgi almak istiyorum:\n' + s); });
  // Galeri büyütme
  const zs = $$('[data-zoom]');
  if (zs.length) { const d = document.createElement('dialog'); d.className = 'lb'; d.setAttribute('aria-label', 'Görsel'); d.innerHTML = '<img alt=""><div><button type="button" data-p="-1">Önceki</button><button type="button" data-p="1">Sonraki</button><button type="button" data-x>Kapat</button></div>'; document.body.append(d); let k = 0; const show = (i) => { k = (i + zs.length) % zs.length; const m = $('img', zs[k]), t = $('img', d); t.src = m.currentSrc && innerWidth < 800 ? m.currentSrc : m.src; t.alt = m.alt; }; zs.forEach((z, i) => z.addEventListener('click', () => { show(i); d.showModal(); })); d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-x]')) d.close(); const p = e.target.dataset.p; if (p) show(k + +p); }); d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(k + 1); if (e.key === 'ArrowLeft') show(k - 1); }); }
  // Formlar
  const konu = new URLSearchParams(location.search).get('konu'); if (konu) $$('select[name=konu]').forEach((s) => { if ([...s.options].some((o) => o.value === konu)) s.value = konu; });
  const say = (f, t, err) => { const m = $('[data-msg]', f); m.textContent = t; m.classList.toggle('err', !!err); };
  const send = async (f) => { const b = $('[type=submit]', f); if (f.getAttribute('action') === '#') { say(f, 'Bu ön izlemede gönderim kapalı. Sunucudaki demoda çalışır.'); return false; } b.disabled = true; say(f, 'Gönderiliyor…'); try { const r = await fetch(f.action, { method: 'POST', headers: { accept: 'application/json' }, body: new URLSearchParams(new FormData(f)) }), j = await r.json(); say(f, j.mesaj, !r.ok); return r.ok; } catch { say(f, 'Bağlantı kurulamadı. Lütfen tekrar deneyin.', true); return false; } finally { b.disabled = false; } };
  $$('[data-form]').forEach((f) => f.addEventListener('submit', async (e) => { e.preventDefault(); if (await send(f)) f.reset(); }));
  const bf = $('[data-book]');
  if (bf) {
    const base = bf.dataset.book, stay = bf.dataset.mode === 'stay', days = $('[data-days]', bf), slots = $('[data-slots]', bf), note = (t) => { const p = document.createElement('p'); p.className = 'fine'; p.textContent = t; slots.replaceChildren(p); };
    const get = async (q) => { const r = await fetch(`${base}/_musait?` + new URLSearchParams(q)); if (!r.ok) throw 0; return r.json(); };
    if (stay) { const q = new URLSearchParams(location.search); if (q.get('giris')) bf.elements.tarih.value = q.get('giris'); if (q.get('cikis')) bf.elements.cikis.value = q.get('cikis'); const chk = async () => { const a = $('[data-avail]', bf), t = bf.elements.tarih.value, c = bf.elements.cikis.value; if (!t || !c) return; if (!base) { a.textContent = 'Müsaitlik sunucudaki demoda görünür.'; return; } try { const j = await get({ tarih: t, cikis: c, konu: bf.elements.konu.value }); a.textContent = j.mesaj; } catch { a.textContent = 'Müsaitlik alınamadı.'; } }; bf.addEventListener('change', chk); chk(); }
    else {
      const fmt = (d, o) => d.toLocaleDateString('tr-TR', { ...o, timeZone: 'UTC' }), today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
      for (let i = 0; i < 21; i++) { const d = new Date(Date.parse(today + 'T00:00:00Z') + i * 864e5), l = document.createElement('label'), r = document.createElement('input'), s = document.createElement('small'); r.type = 'radio'; r.name = 'tarih'; r.required = true; r.value = d.toISOString().slice(0, 10); s.textContent = fmt(d, { weekday: 'short' }); l.append(r, s, fmt(d, { day: 'numeric', month: 'short' })); days.append(l); }
      const load = async () => { const t = new FormData(bf).get('tarih'); if (!t) return; if (!base) { note('Boş saatler sunucudaki demoda görünür.'); return; } note('Saatler yükleniyor…'); try { const j = await get({ tarih: t, kisi: bf.elements.kisi?.value || '' }); if (!j.saatler.length) return note('Bu gün için uygun saat yok. Başka bir gün seçin.'); slots.replaceChildren(...j.saatler.map((s) => { const l = document.createElement('label'), r = document.createElement('input'); r.type = 'radio'; r.name = 'saat'; r.required = true; r.value = s.saat; r.disabled = !s.bos; l.append(r, s.saat); return l; })); } catch { note('Saatler alınamadı. Lütfen tekrar deneyin.'); } };
      bf.addEventListener('change', (e) => { if (e.target.name === 'tarih' || e.target.name === 'kisi') load(); }); bf.reload = load;
    }
    bf.addEventListener('submit', async (e) => { e.preventDefault(); const ok = await send(bf); if (ok) { bf.elements.ad.value = ''; bf.elements.telefon.value = ''; } bf.reload?.(); });
  }
})();

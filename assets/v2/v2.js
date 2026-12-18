/* AM WEAR storefront v2 — shared runtime */
(function () {
  'use strict';
  const S = window.SHOP;
  // preview = any Cloudflare Pages preview host that is not the live store
  const PREVIEW = /\.pages\.dev$/i.test(location.hostname) && location.hostname !== 'amwear.pages.dev';
  const WHATSAPP = '201031441064';
  const ICON = {
    home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>',
    grid: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/></svg>',
    cart: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    more: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    moon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>',
    sun: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg>',
    star: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/></svg>'
  };
  const esc = S.esc, money = S.money, fmt = S.fmt;
  const off = p => (p.was && p.was > p.price ? Math.round((p.was - p.price) / p.was * 100) : 0);

  /* ---------- chrome ---------- */
  function mount(opts) {
    const page = opts.page || '';
    const header = document.querySelector('[data-header]');
    if (header) {
      header.innerHTML = `
        <div class="top__row">
          <a class="brand" href="/"><img src="/assets/img/amwear-logo.jpg" alt=""><span dir="ltr">AM WEAR</span></a>
          <span class="top__spacer"></span>
          ${opts.search === false ? '' : ''}
          <button class="iconbtn themebtn" type="button" data-theme-toggle aria-pressed="false" aria-label="الوضع الليلي" title="الوضع الليلي"><span class="i-moon">${ICON.moon}</span><span class="i-sun">${ICON.sun}</span></button>
          <a class="iconbtn cartbtn" href="/checkout" aria-label="السلة">${ICON.cart}<b data-cart-count>0</b></a>
        </div>
        ${opts.search ? `<label class="search">${ICON.search}<input type="search" data-search placeholder="أبحث عن..." aria-label="ابحث في المنتجات"></label>` : ''}`;
    }
    const nav = document.querySelector('[data-nav]');
    if (nav) {
      nav.innerHTML = `<ul>
        <li><a href="/" ${page === 'home' ? 'aria-current="page"' : ''}><span class="nav__icon">${ICON.home}</span>الرئيسية</a></li>
        <li><a href="/#catalog" ${page === 'cats' ? 'aria-current="page"' : ''}><span class="nav__icon">${ICON.grid}</span>الأقسام</a></li>
        <li><a href="/checkout" ${page === 'cart' ? 'aria-current="page"' : ''}><span class="nav__icon">${ICON.cart}<span class="nav__badge" data-cart-count>0</span></span>السلة</a></li>
        <li><a href="#" data-more ${page === 'more' ? 'aria-current="page"' : ''}><span class="nav__icon">${ICON.more}</span>المزيد</a></li>
      </ul>`;
      nav.querySelector('[data-more]').addEventListener('click', e => { e.preventDefault(); moreSheet(); });
    }
    if (PREVIEW) previewNote();
    S.launch();
  }

  function previewNote() {
    const bar = document.createElement('div');
    bar.className = 'preview-note';
    bar.style.margin = '0';
    bar.style.borderRadius = '0';
    bar.style.borderInline = '0';
    bar.textContent = 'نسخة تجريبية للمراجعة — الطلبات مش بتتسجل هنا.';
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function moreSheet() {
    sheet('المزيد', `
      <a class="btn alt block" href="/reviews">آراء العملاء</a>
      <a class="btn alt block" href="/pages/shipping.html">سياسة الشحن</a>
      <a class="btn alt block" href="/pages/returns.html">سياسة الاستبدال والاسترجاع</a>
      <a class="btn alt block" href="/pages/terms.html">شروط الاستخدام</a>
      <a class="btn alt block" href="/pages/privacy.html">سياسات الخصوصية</a>
      <a class="btn wa block" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">كلّمنا على واتساب</a>`);
  }

  function sheet(title, html) {
    const wrap = document.createElement('div');
    wrap.className = 'sheet';
    wrap.innerHTML = `<div class="sheet__box" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet__head"><h3>${esc(title)}</h3><button class="sheet__close" type="button" aria-label="إغلاق">✕</button></div>
      <div data-body>${html}</div></div>`;
    const close = () => wrap.remove();
    wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
    wrap.querySelector('.sheet__close').addEventListener('click', close);
    document.body.appendChild(wrap);
    return { root: wrap, body: wrap.querySelector('[data-body]'), close };
  }

  /* ---------- catalog ---------- */
  async function loadCatalog() {
    const products = await S.catalog();
    return products;
  }

  function cardHTML(p) {
    const d = off(p);
    return `<article class="card" data-name="${esc(p.name)}">
      <a class="card__photo" href="/p/${encodeURIComponent(p.code)}" aria-label="${esc(p.name)}">
        <img src="${esc(S.safeImg(p.images[0] && p.images[0].url))}" alt="${esc(p.name)}" loading="lazy">
        ${d ? `<span class="badge">-${d}%</span>` : ''}
      </a>
      <div class="card__body">
        <a class="card__name" href="/p/${encodeURIComponent(p.code)}">${esc(p.name)}</a>
        <p class="price"><strong>${money(p.price)}</strong>${p.was ? `<s>${money(p.was)}</s>` : ''}</p>
        <button class="btn" type="button" data-quick="${esc(p.code)}">أضف للسلة</button>
      </div>
    </article>`;
  }

  function renderGrid(el, products) {
    if (!products.length) { el.innerHTML = '<p class="grid-empty">مفيش منتجات ظاهرة دلوقتي.</p>'; return; }
    el.innerHTML = products.map(cardHTML).join('');
    el.querySelectorAll('[data-quick]').forEach(b => {
      b.addEventListener('click', () => {
        const p = products.find(x => x.code === b.dataset.quick);
        if (p) quickAdd(p);
      });
    });
  }

  function quickAdd(p) {
    const sizes = p.sizes || [], colors = p.colors || [];
    const ui = sheet(p.name, `
      <p class="muted small" style="margin:0">${money(p.price)}${p.was ? ` بدل ${money(p.was)}` : ''}</p>
      <div class="pick"><span class="pick__label">اللون</span><div class="pick__row" data-colors>${colors.map((c, i) => `<button type="button" data-color="${esc(c)}" aria-pressed="${i === 0}">${esc(c)}</button>`).join('')}</div></div>
      <div class="pick"><span class="pick__label">المقاس</span><div class="pick__row" data-sizes>${sizes.map(s => `<button type="button" data-size="${esc(s)}" aria-pressed="false">${esc(s)}</button>`).join('')}</div></div>
      <p class="msg" data-msg></p>
      <button class="btn block" type="button" data-add>أضف للسلة</button>`);
    let color = colors[0] || '', size = '';
    ui.body.querySelectorAll('[data-color]').forEach(b => b.addEventListener('click', () => {
      color = b.dataset.color;
      ui.body.querySelectorAll('[data-color]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
    ui.body.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => {
      size = b.dataset.size;
      ui.body.querySelectorAll('[data-size]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
    ui.body.querySelector('[data-add]').addEventListener('click', () => {
      const msg = ui.body.querySelector('[data-msg]');
      if (!size) { msg.className = 'msg err'; msg.textContent = 'اختار المقاس الأول.'; return; }
      const ok = S.add([{ code: p.code, name: p.name, color, size, qty: 1, img: (p.images[0] || {}).url || '' }]);
      if (!ok) { msg.className = 'msg err'; msg.textContent = 'السلة وصلت الحد الأقصى (٣٠ قطعة).'; return; }
      ui.close();
      toast('اتضاف للسلة');
    });
  }

  function toast(text) {
    const t = document.createElement('div');
    t.textContent = text;
    t.style.cssText = 'position:fixed;inset-inline:0;bottom:calc(96px + env(safe-area-inset-bottom));margin:auto;width:max-content;max-width:88%;background:#0b0b0b;color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;z-index:80';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 1900);
  }

  /* ---------- counters ---------- */
  function counters(el) {
    if (!el) return;
    el.innerHTML = `<div class="count"><b data-c="visits">—</b><span>زيارة</span></div>
      <div class="count"><b data-c="likes">—</b><span>إعجاب</span></div>
      <div class="count"><b data-c="shares">—</b><span>مشاركة</span></div>
      <div class="count"><b data-c="purchases">—</b><span>طلب متقدم</span></div>
      <div class="acts"><button class="btn alt" type="button" data-like>أعجبني</button><button class="btn alt" type="button" data-share>شارك</button></div>
      <p class="note">«طلب متقدم» = أوردر اتسجل على المتجر، مش مبيعات مؤكدة.</p>`;
    const set = c => { if (!c) return; for (const k of ['visits', 'likes', 'shares', 'purchases']) { const n = el.querySelector(`[data-c="${k}"]`); if (n) n.textContent = fmt(c[k] || 0); } };
    let tries = 0;
    (async function pull() {
      try { const r = await S.counters(); if (r && r.ok) return set(r.counters); } catch (e) { }
      if (++tries < 3) setTimeout(pull, 2500);
    })();
    const liked = () => { try { return localStorage.getItem('amwear.liked') === '1'; } catch (e) { return false; } };
    const like = el.querySelector('[data-like]');
    const paintLike = () => { like.textContent = liked() ? 'معجب ✓' : 'أعجبني'; like.disabled = liked(); };
    paintLike();
    like.addEventListener('click', async () => {
      like.disabled = true;
      try { const r = await S.count('like'); if (r && r.counters) set(r.counters); if (r && r.ok) { try { localStorage.setItem('amwear.liked', '1'); } catch (e) { } } } catch (e) { }
      paintLike();
    });
    el.querySelector('[data-share]').addEventListener('click', async () => {
      const link = location.origin + location.pathname.replace(/[^/]*$/, '');
      const bump = async () => { try { const r = await S.count('share'); if (r && r.counters) set(r.counters); } catch (e) { } };
      if (navigator.share) { try { await navigator.share({ title: 'AM WEAR', url: link }); await bump(); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(link); await bump(); toast('اللينك اتنسخ'); } catch (e) { toast('انسخ اللينك من شريط العنوان'); }
    });
  }

  /* ---------- ref box ---------- */
  function refBox(el) {
    if (!el) return;
    el.innerHTML = `<button type="button" class="refbox__toggle" data-toggle aria-expanded="false">عندك كود مسوّق؟</button>
      <div class="refbox__panel" data-panel hidden>
        <label class="small muted" for="refInput">كود المسوّق</label>
        <input id="refInput" dir="ltr" maxlength="20" autocomplete="off" placeholder="AMW-M-XXXX">
        <button class="btn" type="button" data-save>تأكيد الكود</button>
      </div>
      <p class="refbox__msg" data-msg role="status"></p>`;
    const panel = el.querySelector('[data-panel]'), input = el.querySelector('#refInput'), msg = el.querySelector('[data-msg]'), toggle = el.querySelector('[data-toggle]');
    const paint = () => {
      const code = S.ref();
      if (code) { msg.className = 'refbox__msg ok'; msg.textContent = 'كود المسوّق: ' + code + ' ✓'; panel.hidden = true; toggle.setAttribute('aria-expanded', 'false'); }
      else { msg.className = 'refbox__msg'; msg.textContent = ''; }
    };
    paint();
    toggle.addEventListener('click', () => { const open = panel.hidden; panel.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); if (open) input.focus(); });
    el.querySelector('[data-save]').addEventListener('click', async () => {
      const code = input.value.trim().toUpperCase();
      if (!/^[A-Z0-9_-]{2,20}$/.test(code)) { msg.className = 'refbox__msg err'; msg.textContent = 'اكتب الكود صح.'; return; }
      msg.className = 'refbox__msg'; msg.textContent = 'بنأكد الكود…';
      try {
        const r = await S.request('affCheck', { code });
        if (r && r.ok) { S.setRef(code); input.value = ''; paint(); }
        else { msg.className = 'refbox__msg err'; msg.textContent = 'الكود مش موجود. راجع الكود مع الكابتن.'; }
      } catch (e) { msg.className = 'refbox__msg err'; msg.textContent = 'مش قادر أوصل للسيرفر. جرّب تاني.'; }
    });
  }

  window.V2 = { PREVIEW, WHATSAPP, ICON, esc, money, fmt, off, mount, loadCatalog, renderGrid, quickAdd, toast, sheet, counters, refBox, previewNote };
})();

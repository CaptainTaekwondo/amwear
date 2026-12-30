/* AM WEAR — product / landing page runtime (shared) */
(function () {
'use strict';
const MODE = document.body.dataset.page === 'landing' ? 'landing' : 'product';
const BASE = MODE === 'landing' ? '/l/' : '/p/';
const SIZE_W = { 'L': '٦٠–٧٠ كجم', 'XL': '٧٠–٨٠ كجم', '2XL': '٨٠–٩٠ كجم', '3XL': '٩٠–١٠٠ كجم' };
const ZONES = ['المحلة الكبرى', 'سمنود', 'طنطا', 'أبو علي'];
const MAX_PIECES = 30;

window.addEventListener('DOMContentLoaded', async () => {
  const S = window.SHOP, V = window.V2;
  V.mount({ page: MODE, search: false });
  const $ = s => document.querySelector(s);
  const money = V.money;

  const pathCode = (location.pathname.match(/\/[pl]\/([^\/]+)\/?$/i) || [])[1];
  const qCode = new URL(location.href).searchParams.get('product');
  const wanted = decodeURIComponent(pathCode || qCode || 'SWISS').trim().toUpperCase();
  let product = null, images = [], idx = 0, pSide = 'front', qty = 1, lines = [], orderToken = S.token();
  const gov = $('#oGov');
  ZONES.forEach(z => gov.append(new Option(z, z)));
  const soon = new Option('باقي المناطق — قريبًا', ''); soon.disabled = true; gov.append(soon);

  /* ---- gallery ---- */
  // AM WEAR's original picture system: full (uncropped) shot on a dark stage,
  // a thumb rail, hold the picture to see the back, and the colour picker swaps the colour.
  const parseView = url => {
    const m = String(url).match(/(boy|girl|couples)[-_]?(black|white)?(?:[-_](front|back))?/i);
    return m ? { url, model: m[1].toLowerCase(), color: (m[2] || '').toLowerCase(), side: (m[3] || 'front').toLowerCase() } : { url, model: '', color: '', side: 'front' };
  };
  let views = [];
  const colorKey = name => { const t = String(name || ''); if (/أبيض|white/i.test(t)) return 'white'; if (/أسود|black/i.test(t)) return 'black'; return ''; };
  const findView = (model, color, side) => views.find(v => v.model === model && v.side === side && (!v.color || !color || v.color === color)) || null;

  const paintImage = () => {
    if (!images.length) return;
    $('#stage').src = images[idx].url;
    $('#stage').alt = product.name;
    const count = $('#count');
    if (count) count.textContent = V.fmt(idx + 1) + ' من ' + V.fmt(images.length);
    if (window.__sideUI) window.__sideUI();
  };

  // A photo that fails to load leaves the stage black instead of a broken-image icon or alt text.
  document.addEventListener('error', e => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.closest && (t.closest('.lp-stage') || t.closest('.rail') || t.closest('.gallery'))) {
      t.removeAttribute('src'); t.alt = '';
    }
  }, true);

  const LG = MODE === 'landing' && !!document.getElementById('rail');
  let gModel = (views.find(v => v.side === 'front' && v.model) || {}).model || '';
  let gSide = 'front';
  let gColor = '';
  const stageEl = $('#gallery'), stageB = $('#stageBack'), rail = $('#rail'), hint = $('#hint');
  const modelsOf = () => [...new Set(views.filter(v => v.model).map(v => v.model))];

  const paintGallery = () => {
    if (!LG) return;
    const front = findView(gModel, gColor, 'front') || views.find(v => v.side === 'front') || views[0];
    const back = findView(gModel, gColor, 'back');
    if (front) {
      if ($('#stage').getAttribute('src') !== front.url) $('#stage').src = front.url;
      $('#stage').alt = product.name + (gColor === 'white' ? ' — أبيض' : gColor === 'black' ? ' — أسود' : '');
    }
    if (back) { if (stageB.getAttribute('src') !== back.url) stageB.src = back.url; }
    else stageB.removeAttribute('src');
    stageEl.classList.toggle('show-back', !!back && gSide === 'back');
    if (hint) hint.hidden = !back;
    rail.innerHTML = modelsOf().map(mdl => {
      const v = views.find(x => x.model === mdl && x.color === gColor && x.side === 'front') || views.find(x => x.model === mdl);
      const on = mdl === gModel && gSide === 'front';
      return `<button type="button" class="${on ? 'is-on' : ''}" data-model="${mdl}" aria-pressed="${on}" aria-label="${mdl}"><img src="${V.esc(v.url)}" alt="" loading="lazy"></button>`;
    }).join('') + (findView(gModel, gColor, 'back') ? `<button type="button" class="${gSide === 'back' ? 'is-on' : ''}" data-back="1" aria-pressed="${gSide === 'back'}" aria-label="الظهر"><img src="${V.esc(findView(gModel, gColor, 'back').url)}" alt="" loading="lazy"></button>` : '');
    rail.querySelectorAll('[data-model]').forEach(b => b.onclick = () => { gModel = b.dataset.model; gSide = 'front'; paintGallery(); });
    const backBtn = rail.querySelector('[data-back]');
    if (backBtn) backBtn.onclick = () => { gSide = gSide === 'back' ? 'front' : 'back'; paintGallery(); };
    if (window.__sideUI) window.__sideUI();
  };

  if (LG) {
    paintGallery();
    $('#prev').onclick = () => { const m = modelsOf(); const i = m.indexOf(gModel); gModel = m[(i - 1 + m.length) % m.length]; gSide = 'front'; paintGallery(); };
    $('#next').onclick = () => { const m = modelsOf(); const i = m.indexOf(gModel); gModel = m[(i + 1) % m.length]; gSide = 'front'; paintGallery(); };
    let holdTimer = null, sx = 0, sy = 0, mode = 'idle';
    const settle = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } mode = 'idle'; stageEl.classList.toggle('show-back', gSide === 'back'); };
    stageEl.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      sx = e.clientX; sy = e.clientY; mode = 'pending';
      holdTimer = setTimeout(() => { if (mode === 'pending' && findView(gModel, gColor, 'back')) { mode = 'hold'; stageEl.classList.add('show-back'); } }, 120);
    });
    stageEl.addEventListener('pointermove', e => {
      if (mode !== 'pending') return;
      const dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy);
      if (dx > 10 && dx > dy * 1.5) { mode = 'swipe'; if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } }
      else if (dy > 10) { mode = 'scroll'; if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } }
    });
    stageEl.addEventListener('pointerup', e => {
      const dx = e.clientX - sx;
      if (mode === 'swipe' && Math.abs(dx) > 40) {
        const m = modelsOf(); const i = m.indexOf(gModel);
        gModel = m[(i + (dx < 0 ? 1 : -1) + m.length) % m.length]; gSide = 'front';
        settle(); paintGallery(); return;
      }
      if (mode === 'hold') { settle(); paintGallery(); return; }
      // a plain tap on the picture flips it to the other side
      if (mode === 'pending' && findView(gModel, gColor, 'back')) gSide = gSide === 'back' ? 'front' : 'back';
      settle(); paintGallery();
    });
    ['pointercancel', 'pointerleave'].forEach(ev => stageEl.addEventListener(ev, () => { settle(); paintGallery(); }));
    stageEl.addEventListener('contextmenu', e => e.preventDefault());
    stageEl.addEventListener('dragstart', e => e.preventDefault());
    window.__galleryColor = name => { const k = colorKey(name); if (!k) return; gColor = k; gSide = 'front'; paintGallery(); };
    const sidesEl = $('#sides');
    if (sidesEl) {
      window.__sideUI = () => {
        const hasBack = !!findView(gModel, gColor, 'back');
        sidesEl.hidden = !hasBack;
        sidesEl.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.side === 'back') === (gSide === 'back'))));
      };
      sidesEl.querySelectorAll('[data-side]').forEach(b => b.onclick = () => { gSide = b.dataset.side; paintGallery(); });
    }
  } else {
    // Product page: same picture system — the whole photo (never cropped), a visible
    // front/back switch for a normal tap, and hold-to-see-back kept from the original store.
    const stageB = $('#stageBack'), gal = $('#gallery'), sidesEl = $('#sides');
    const backFor = i => {
      // Index into the slide list, not the parsed view list (they differ once the
      // extra back shots are spliced in).
      const img = images[i];
      const v = img ? parseView(img.url) : null;
      if (!v || v.side === 'back') return null;
      return views.find(x => x.side === 'back' && (!v.model || x.model === v.model) && (!v.color || !x.color || x.color === v.color)) || null;
    };
    window.__sideUI = () => {
      const back = backFor(idx);
      if (stageB) { if (back) stageB.src = back.url; else stageB.removeAttribute('src'); }
      gal.classList.toggle('show-back', !!back && pSide === 'back');
      if (sidesEl) {
        sidesEl.hidden = !back;
        sidesEl.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.side === 'back') === (pSide === 'back'))));
      }
    };
    if (sidesEl) sidesEl.querySelectorAll('[data-side]').forEach(b => b.onclick = () => { pSide = b.dataset.side; window.__sideUI(); });
    const go = d => { idx = (idx + d + images.length) % images.length; pSide = 'front'; paintImage(); };
    $('#prev').onclick = () => go(-1);
    $('#next').onclick = () => go(1);
    let touchX = null, holdT = null, moved = false, held = false;
    const release = () => { if (holdT) { clearTimeout(holdT); holdT = null; } };
    gal.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      touchX = e.clientX; moved = false; held = false;
      holdT = setTimeout(() => { if (!moved && backFor(idx)) { held = true; pSide = 'back'; window.__sideUI(); } }, 140);
    });
    gal.addEventListener('pointermove', e => {
      if (touchX === null) return;
      if (Math.abs(e.clientX - touchX) > 10) { moved = true; release(); }
    });
    gal.addEventListener('pointerup', e => {
      release();
      if (touchX === null) return;
      const dx = e.clientX - touchX; touchX = null;
      if (Math.abs(dx) > 40) { go(dx < 0 ? 1 : -1); return; }
      if (held) { held = false; pSide = 'front'; window.__sideUI(); return; }
      // a plain tap on the picture flips it to the other side
      if (backFor(idx)) { pSide = pSide === 'back' ? 'front' : 'back'; window.__sideUI(); }
    });
    // Only a hold is cancelled here: a plain tap already flipped the picture in pointerup,
    // and the pointerleave that follows it must not undo that.
    ['pointercancel', 'pointerleave'].forEach(ev => gal.addEventListener(ev, () => {
      release();
      if (held) { held = false; pSide = 'front'; window.__sideUI(); }
    }));
  }

  /* ---- load ---- */
  try {
    const list = await V.loadCatalog();
    product = list.find(p => p.code === wanted) || (wanted === 'SWISS' ? list[0] : null);
    if (!product && list.length) { location.replace('/'); return; }
  } catch (e) {
    $('#oMsg').className = 'msg err'; $('#oMsg').textContent = 'تعذر تحميل المنتج دلوقتي. جرّب تحديث الصفحة.';
  }
  if (!product) return;

  // The ARVO skin frames the model tight, so it uses its own cropped set in /assets/arvo/img.
  // Same filenames as the catalog pictures, so the catalog keeps one list of photos.
  const arvoSkin = !!document.querySelector('link[rel=stylesheet][href*="/assets/arvo/"]');
  const arvoImg = url => (arvoSkin ? String(url).replace('/assets/img/model/', '/assets/arvo/img/') : url);
  const catalogImages = (product.images || []).map(i => ({ url: arvoImg(S.safeImg(i.url)) })).filter(i => i.url && !/amwear-logo/.test(i.url));
  views = catalogImages.map(i => parseView(i.url));
  // Photos that exist in the set but are not listed in the catalog (the girl's back,
  // and the couples' second outfit). They are not slides: they only feed the front/back
  // flip and the colour swap, so the gallery stays at the five slides Captain asked for.
  ['girl-black-back', 'girl-white-back', 'couples-black'].forEach(name => {
    const u = arvoImg('/assets/img/model/' + name + '.jpg');
    if (views.some(v => v.url === u)) return;
    views.push(parseView(u));
  });
  // The gallery is exactly five slides, in this order: boy black, boy white, girl black,
  // girl white, couples. Back shots and the couples' other outfit never become slides.
  const SLIDES = [['boy', 'black'], ['boy', 'white'], ['girl', 'black'], ['girl', 'white'], ['couples', 'white']];
  images = SLIDES.map(([model, color]) => {
    const v = views.find(x => x.side === 'front' && x.model === model && x.color === color)
      || views.find(x => x.side === 'front' && x.model === model);
    return v ? { url: v.url } : null;
  }).filter(Boolean);
  if (!images.length) images = catalogImages;
  idx = 0;
  paintImage();
  if (LG) {
    gModel = (views.find(v => v.side === 'front' && v.model) || {}).model || '';
    gColor = colorKey((product.colors || [])[0]) || (views.find(v => v.color) || {}).color || '';
    paintGallery();
  }

  if (product.offline) {
    const note = document.getElementById('offlineNote');
    note.hidden = false; note.className = 'msg';
    note.textContent = 'الطلب على المنتج ده بيتبعت على واتساب المتجر لحد ما يتسجل في النظام.';
    const send = document.getElementById('oSend');
    if (send) send.textContent = 'أرسل الطلب على واتساب';
  }
  document.title = product.name + ' | AM WEAR';
  const canon = document.querySelector('link[rel=canonical]'); if (canon) canon.href = location.origin + BASE + encodeURIComponent(product.code);
  const ogT = document.querySelector('meta[property="og:title"]'); if (ogT) ogT.content = product.name + ' | AM WEAR';
  const ogU = document.querySelector('meta[property="og:url"]'); if (ogU) ogU.content = location.origin + BASE + encodeURIComponent(product.code);
  const ogI = document.querySelector('meta[property="og:image"]'); if (ogI && images[0] && /^https?:/.test(images[0].url)) ogI.content = images[0].url;
  const twI = document.querySelector('meta[name="twitter:image"]'); if (twI && images[0] && /^https?:/.test(images[0].url)) twI.content = images[0].url;
  $('#pName').textContent = product.name;
  $('#pDesc').textContent = product.description || '';

  const tierFor = n => { const t = (product.tiers || []).filter(x => n >= x.min).sort((a, b) => b.min - a.min)[0]; return t ? t.price : product.price; };
  const disc = product.was && product.was > product.price ? Math.round((product.was - product.price) / product.was * 100) : 0;

  const paintPrice = () => {
    const unit = tierFor(qty), total = unit * qty;
    const wasTotal = product.was ? product.was * qty : 0;
    const saveTotal = wasTotal ? wasTotal - total : 0;
    // Old price first (right side in Arabic), struck in red so the offer reads at a glance,
    // then the live price in gold, then the discount badge and the saving.
    const priceHTML = (wasTotal ? `<s>${money(wasTotal)}</s>` : '')
      + `<strong>${money(total)}</strong>`
      + (disc ? `<span class="off">خصم ${V.fmt(disc)}%</span>` : '')
      + (saveTotal > 0 ? `<span class="save">وفّر ${V.fmt(saveTotal)} ج</span>` : '')
      + (qty > 1 ? `<span class="qtyunit">${money(unit)} للقطعة</span>` : '');
    const pBox = $('#pPrice'); if (pBox) pBox.innerHTML = priceHTML;
    const pTop = $('#pPriceTop'); if (pTop) pTop.innerHTML = priceHTML;
    $('#barPrice').textContent = money(total);
    $('#barUnit').textContent = qty > 1 ? money(unit) + ' للقطعة' : 'للقطعة';
  };

  /* ---- stock (real) ---- */
  const stock = Number(product.stock) || 0;
  if (stock <= 0) {
    $('#stock').hidden = false;
    $('#stock').classList.add('low');
    $('#stockText').textContent = 'خلص المخزون';
    $('#stockPct').textContent = '';
    $('#stockBar').style.width = '100%';
    const send = document.getElementById('oSend');
    if (send) { send.disabled = true; send.textContent = 'خلص المخزون'; }
  }
  if (stock > 0) {
    $('#stock').hidden = false;
    const total = Number(product.stockTotal) || 0;
    $('#stockText').textContent = total > stock ? `متبقي ${V.fmt(stock)} من ${V.fmt(total)} قطعة` : `متبقي ${V.fmt(stock)} قطعة في المخزون`;
    const bar = $('#stockBar'), pctEl = $('#stockPct');
    if (total > stock) {
      const pct = Math.max(2, Math.min(100, Math.round(stock / total * 100)));
      if (bar) bar.style.width = pct + '%';
      if (pctEl) { pctEl.hidden = false; pctEl.textContent = pct + '%'; }
    } else {
      if (bar && bar.parentElement) bar.parentElement.hidden = true;
      if (pctEl) pctEl.hidden = true;
    }
    if (stock <= 5) $('#stock').classList.add('low');
  }

  /* ---- offers (real tiers) ---- */
  const tiers = (product.tiers || []).filter(t => t.min >= 2).sort((a, b) => a.min - b.min);
  const offers = [{ n: 1, unit: product.price }, ...tiers.map(t => ({ n: t.min, unit: t.price }))];
  const renderOffers = () => {
    $('#offers').innerHTML = offers.map(o => {
      const save = product.was ? (product.was - o.unit) * o.n : 0;
      return `<button class="offer" type="button" data-n="${o.n}" aria-pressed="${qty === o.n}">
        <span class="offer__dot"></span>
        <span><span class="offer__t">${o.n === 1 ? 'قطعة واحدة' : o.n + ' قطع'}</span>
          <span class="offer__p">${money(o.unit)} للقطعة${product.was ? `<br>بدل ${money(product.was * o.n)}` : ''}${o.n > 1 ? ` · الإجمالي ${money(o.unit * o.n)}` : ''}</span></span>
        <span class="offer__save">${save > 0 ? 'وفّر ' + V.fmt(save) + ' ج' : money(o.unit * o.n)}</span>
      </button>`;
    }).join('');
    $('#offers').querySelectorAll('[data-n]').forEach(b => b.onclick = () => setQty(Number(b.dataset.n)));
  };

  const setQty = n => {
    qty = Math.max(1, Math.min(MAX_PIECES, n));
    if (lines.length > qty) lines = lines.slice(0, qty);
    while (lines.length < qty) lines.push({ color: product.colors[0] || '', size: '' });
    renderOffers(); renderPieces(); paintPrice(); paintSummary();
  };

  const renderPieces = () => {
    $('#pieces').innerHTML = `<div class="panel__title">اللون والمقاس</div>` + lines.map((l, i) => `
      <div class="piece" data-i="${i}">
        <b>القطعة ${i + 1}</b>
        <div class="pick"><span class="pick__label">اللون</span><div class="pick__row">${product.colors.map(c => `<button type="button" data-color="${V.esc(c)}" data-i="${i}" aria-pressed="${l.color === c}">${V.esc(c)}</button>`).join('')}</div></div>
        <div class="pick"><span class="pick__label">المقاس</span><div class="pick__row">${product.sizes.map(s => `<button type="button" data-size="${V.esc(s)}" data-i="${i}" aria-pressed="${l.size === s}">${V.esc(s)}</button>`).join('')}</div></div>
      </div>`).join('');
    const press = (row, active) => row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === active)));
    $('#pieces').querySelectorAll('[data-color]').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.i); lines[i].color = b.dataset.color;
      press(b.parentElement, b);
      if (i === 0 && window.__galleryColor) window.__galleryColor(b.dataset.color);
      // Product page: the picture follows the colour on whichever model is on screen.
      // The landing page handles this itself through __galleryColor.
      if (!LG) {
        const wantColor = colorKey(b.dataset.color);
        const curModel = (parseView(images[idx] && images[idx].url) || {}).model || '';
        const hit = images.findIndex(x => {
          const v = parseView(x.url);
          return v.side === 'front' && v.color === wantColor && (!curModel || v.model === curModel);
        });
        if (hit >= 0) { idx = hit; pSide = 'front'; paintImage(); }
        else if (curModel) {
          // The couples slide is the only one without a slide per colour, so the photo
          // swaps inside that slide instead of jumping the gallery to a new position.
          const alt = views.find(v => v.side === 'front' && v.model === curModel && v.color === wantColor);
          if (alt) { images[idx] = { url: alt.url }; pSide = 'front'; paintImage(); }
        }
      }
      paintSummary();
    });
    $('#pieces').querySelectorAll('[data-size]').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.i); lines[i].size = b.dataset.size;
      press(b.parentElement, b);
      paintSummary();
    });
  };

  /* ---- specs ---- */
  $('#specs').innerHTML = `
    <div><dt>الخامة</dt><dd>${V.esc(product.description || 'وتر بروف ووش سويسري')}</dd></div>
    <div><dt>المقاسات</dt><dd>${product.sizes.map(s => `${V.esc(s)} ${SIZE_W[s] ? '(' + SIZE_W[s] + ')' : ''}`).join(' · ')}</dd></div>
    <div><dt>الألوان</dt><dd>${product.colors.map(V.esc).join(' · ')}</dd></div>
    <div><dt>التوصيل</dt><dd>من ٣ لـ ٤ أيام عمل — المحلة الكبرى مجاني، سمنود وطنطا وأبو علي ٥٠ ج</dd></div>
    <div><dt>الدفع</dt><dd>الدفع عند الاستلام</dd></div>`;

  /* ---- summary ---- */
  const paintSummary = () => {
    const unit = tierFor(qty), sub = unit * qty, fee = S.fee(gov.value);
    const total = fee === null ? null : sub + fee;
    $('#summary').innerHTML = `
      <div class="sumrow"><span>عدد القطع</span><b>${qty}</b></div>
      <div class="sumrow"><span>إجمالي المنتجات</span><b>${money(sub)}</b></div>
      <div class="sumrow"><span>تكلفة الشحن</span><b>${fee === null ? 'اختار المنطقة' : fee === 0 ? 'مجاني' : money(fee)}</b></div>
      <div class="sumrow total"><span>الإجمالي</span><b>${total === null ? '—' : money(total)}</b></div>`;
  };
  gov.onchange = paintSummary;

  setQty(1);
  const toOrder = () => $('#order').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#barBuy').onclick = toOrder;
  const heroCta = $('#heroCta'); if (heroCta) heroCta.onclick = toOrder;

  /* ---- reviews ---- */
  try {
    const r = await S.request('buyerComments', undefined, product.code);
    const list = (r && r.ok && Array.isArray(r.comments)) ? r.comments : [];
    $('#pdpReviews').innerHTML = list.length
      ? list.map(c => `<article class="review"><div class="review__avatar">${V.esc((c.name || '؟').trim().charAt(0))}</div><div><div class="review__name">${V.esc(c.name)}</div><p class="review__text">${V.esc(c.text)}</p><div class="review__meta">${V.esc(c.date || '')}${c.color ? ' · ' + V.esc(c.color) : ''}${c.size ? ' · ' + V.esc(c.size) : ''}</div></div></article>`).join('')
      : '<p class="empty">لسه مفيش آراء منشورة.</p>';
  } catch (e) { }

  /* ---- order ---- */
  const phoneOk = v => /^01[0125][0-9]{8}$/.test(String(v).replace(/[^0-9]/g, ''));
  $('#orderForm').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#oMsg'), name = $('#oName'), phone = $('#oPhone'), addr = $('#oAddr');
    const mark = (el, bad) => el.closest('.field').classList.toggle('bad', bad);
    mark(name, name.value.trim().length < 3);
    mark(phone, !phoneOk(phone.value));
    mark(gov, !ZONES.includes(gov.value));
    mark(addr, addr.value.trim().length < 10);
    if (name.value.trim().length < 3) { msg.className = 'msg err'; msg.textContent = 'اكتب اسمك بالكامل.'; name.focus(); return; }
    if (!phoneOk(phone.value)) { msg.className = 'msg err'; msg.textContent = 'رقم التليفون لازم يكون رقم مصري صحيح (01xxxxxxxxx).'; phone.focus(); return; }
    if (!ZONES.includes(gov.value)) { msg.className = 'msg err'; msg.textContent = 'اختار منطقة التوصيل.'; gov.focus(); return; }
    if (addr.value.trim().length < 10) { msg.className = 'msg err'; msg.textContent = 'اكتب العنوان بالتفصيل.'; addr.focus(); return; }
    if (lines.some(l => !l.size)) { msg.className = 'msg err'; msg.textContent = 'اختار المقاس لكل قطعة.'; $('#pieces').scrollIntoView({ block: 'center' }); return; }
    if (product.offline) {
      const unit0 = tierFor(qty), sub0 = unit0 * qty, fee0 = S.fee(gov.value) || 0;
      const linesText = lines.map((l, i) => (i + 1) + ') ' + l.color + ' · ' + l.size).join('، ');
      const text = 'طلب AM WEAR\n' + product.name + '\n' + linesText + '\nعدد القطع: ' + qty + '\nالمنتجات: ' + money(sub0) + '\nالشحن: ' + (fee0 === 0 ? 'مجاني' : money(fee0)) + '\nالإجمالي: ' + money(sub0 + fee0) + '\nالاسم: ' + name.value.trim() + '\nالتليفون: ' + phone.value.trim() + '\nالمنطقة: ' + gov.value + '\nالعنوان: ' + addr.value.trim();
      window.open('https://wa.me/' + V.WHATSAPP + '?text=' + encodeURIComponent(text), '_blank');
      msg.className = 'msg ok'; msg.textContent = 'فتحنا واتساب برسالة الطلب — ابعتھا وهنأكد معاك.';
      return;
    }
    if (V.PREVIEW) { msg.className = 'msg err'; msg.textContent = 'نسخة تجريبية للمراجعة — الطلب مش بيتسجل هنا. النسخة الحقيقية على amwear.pages.dev.'; return; }
    const fee = S.fee(gov.value);
    if (fee === null) { msg.className = 'msg err'; msg.textContent = 'مش قادرين نأكد رسوم التوصيل للمنطقة دلوقتي.'; return; }
    const unit = tierFor(qty), sub = unit * qty;
    const payload = {
      name: name.value.trim(), phone: phone.value.trim(), gov: gov.value,
      address: addr.value.trim(), note: $('#oNote').value.trim(),
      items: lines.map(l => ({ code: product.code, size: l.size, color: l.color, qty: 1 })),
      token: orderToken, ref: S.ref(),
      expectedTotal: Math.round((sub + fee) * 100) / 100
    };
    const btn = $('#oSend');
    btn.disabled = true; btn.textContent = 'بنأكد الطلب…'; msg.className = 'msg'; msg.textContent = '';
    try {
      const r = await S.request('orderV2', payload);
      if (r && r.ok && r.receipt) {
        const receipt = r.receipt;
        S.storeReceipt(receipt);
        orderToken = S.token();
        $('#orderForm').hidden = true;
        $('#oDone').hidden = false;
        $('#oNotice').textContent = window.invoiceNotice || '';
        $('#oInvoice').innerHTML = window.receiptMarkup(receipt);
        window.primeReceipt(receipt);
        $('#oPng').onclick = () => window.downloadReceipt(receipt);
        $('#oShare').onclick = () => window.shareReceipt(receipt);
        const wa = `تأكيد طلب AM WEAR\n${receipt.orderNo}\nالمنتج: ${product.name}\nالتوصيل: ${receipt.delivery === 0 ? 'مجاني' : money(receipt.delivery)}\nالإجمالي: ${V.fmt(receipt.total)} ج`;
        $('#oWa').href = `https://wa.me/${V.WHATSAPP}?text=${encodeURIComponent(wa)}`;
        document.querySelector('.buybar').hidden = true;
        $('#oDone').scrollIntoView({ block: 'center' });
      } else {
        msg.className = 'msg err';
        msg.textContent = (r && r.message) ? r.message : 'مش قادر أسجل الطلب دلوقتي — جرّب تاني أو اطلب على واتساب.';
      }
    } catch (err) {
      msg.className = 'msg err';
      msg.textContent = 'الشبكة واقفة أو السيرفر مش رد — بياناتك محفوظة، دوس تأكيد تاني.';
    }
    btn.disabled = false; btn.textContent = 'تأكيد الطلب';
  });
});

})();

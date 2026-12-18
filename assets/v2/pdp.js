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
  let product = null, images = [], idx = 0, qty = 1, lines = [], orderToken = S.token();
  const gov = $('#oGov');
  ZONES.forEach(z => gov.append(new Option(z, z)));
  const soon = new Option('باقي المناطق — قريبًا', ''); soon.disabled = true; gov.append(soon);

  /* ---- gallery ---- */
  const paintImage = () => {
    if (!images.length) return;
    $('#stage').src = images[idx].url;
    $('#stage').alt = product.name;
    $('#count').textContent = V.fmt(idx + 1) + ' من ' + V.fmt(images.length);
  };
  $('#prev').onclick = () => { idx = (idx - 1 + images.length) % images.length; paintImage(); };
  $('#next').onclick = () => { idx = (idx + 1) % images.length; paintImage(); };
  let touchX = null;
  $('#gallery').addEventListener('pointerdown', e => { touchX = e.clientX; });
  $('#gallery').addEventListener('pointerup', e => {
    if (touchX === null) return;
    const dx = e.clientX - touchX; touchX = null;
    if (Math.abs(dx) > 40) { idx = (idx + (dx < 0 ? 1 : -1) + images.length) % images.length; paintImage(); }
  });

  /* ---- load ---- */
  try {
    const list = await V.loadCatalog();
    product = list.find(p => p.code === wanted) || (wanted === 'SWISS' ? list[0] : null);
    if (!product && list.length) { location.replace('/'); return; }
  } catch (e) {
    $('#oMsg').className = 'msg err'; $('#oMsg').textContent = 'تعذر تحميل المنتج دلوقتي. جرّب تحديث الصفحة.';
  }
  if (!product) return;

  images = (product.images || []).map(i => ({ url: S.safeImg(i.url) }));
  if (!images.length) images = [{ url: 'assets/img/amwear-logo.jpg' }];
  paintImage();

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
    $('#pPrice').innerHTML = `<strong>${money(total)}</strong>${product.was ? `<s>${money(product.was * qty)}</s>` : ''}${disc ? `<span class="off">-${disc}%</span>` : ''}${qty > 1 ? `<span class="muted small">${money(unit)} للقطعة</span>` : ''}`;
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
          <span class="offer__p">${money(o.unit)} للقطعة${product.was ? ` · بدل ${money(product.was)}` : ''}</span></span>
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
      const im = (product.images || []).find(x => x.color === b.dataset.color);
      if (im) { const k = images.findIndex(x => x.url === S.safeImg(im.url)); if (k >= 0) { idx = k; paintImage(); } }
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

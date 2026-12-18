const fs = require('node:fs'), assert = require('node:assert/strict');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const [tab] = (await (await fetch('http://127.0.0.1:9534/json/list')).json()).filter(x => x.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl), pending = new Map(), errors = [];
  let i = 0;
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text + ' ' + JSON.stringify(m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || '').slice(0, 200));
    if (m.id && pending.has(m.id)) { const [a, b] = pending.get(m.id); pending.delete(m.id); m.error ? b(new Error(JSON.stringify(m.error))) : a(m.result); }
  };
  await new Promise(r => ws.onopen = r);
  const cmd = (m, p = {}) => new Promise((r, j) => { pending.set(++i, [r, j]); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  const ev = async e => { const x = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception.description); return x.result.value; };
  await cmd('Page.enable'); await cmd('Runtime.enable');
  const base = 'http://127.0.0.1:9533/';
  const wait = async (exp, n = 80) => { for (let k = 0; k < n; k++) { if (await ev(exp)) return true; await sleep(150); } throw Error('wait ' + exp); };
  const shot = async (name, w = 360, h = 760, dpr = 2) => {
    await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, mobile: w < 800, deviceScaleFactor: dpr });
    await sleep(300);
    const b = await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(`/downloads/preview/${name}.png`, Buffer.from(b.data, 'base64'));
  };

  /* home */
  await cmd('Emulation.setDeviceMetricsOverride', { width: 360, height: 760, mobile: true, deviceScaleFactor: 2 });
  await cmd('Page.navigate', { url: base + 'index.html' });
  await wait("document.querySelectorAll('#catalog .card').length>0");
  await sleep(900);
  console.log('HOME cards', await ev("document.querySelectorAll('#catalog .card').length"), 'chips', await ev("document.querySelectorAll('[data-chip]').length"));
  await shot('v2-home-360');
  await ev("window.scrollTo(0,0)");
  /* quick add sheet */
  await ev("document.querySelector('[data-quick]').click()");
  await wait("!!document.querySelector('.sheet [data-add]')");
  await sleep(400);
  await shot('v2-quickadd-360');
  await ev("document.querySelector('.sheet [data-size]').click(); document.querySelector('.sheet [data-add]').click()");
  await sleep(500);
  console.log('CART AFTER QUICK ADD', await ev("localStorage.getItem('amwear.cart.v3')"));
  console.log('CART BADGE', await ev("document.querySelector('[data-cart-count]').textContent"));

  /* product page */
  await cmd('Page.navigate', { url: base + 'product.html' });
  await wait("!!document.getElementById('offers') && document.querySelectorAll('#offers .offer').length>0");
  await sleep(700);
  console.log('OFFERS', await ev("[...document.querySelectorAll('#offers .offer')].map(b=>b.innerText.replace(/\\n/g,' | '))"));
  console.log('STOCK', await ev("document.getElementById('stockText').textContent"));
  await shot('v2-product-360');
  /* pick 3 pieces */
  await ev("document.querySelector('[data-n=\"3\"]').click()");
  await sleep(400);
  console.log('PRICE AFTER 3', await ev("document.getElementById('pPrice').innerText.replace(/\\n/g,' ')"), '| pieces', await ev("document.querySelectorAll('#pieces .piece').length"));
  await ev("document.getElementById('pieces').scrollIntoView({block:'start'})");
  await sleep(300);
  await shot('v2-offers-360');
  /* fill order */
  await ev(`(()=>{const d=document.getElementById('oName');d.value='حسني رشاد';document.getElementById('oPhone').value='01064654324';document.getElementById('oGov').value='المحلة الكبرى';document.getElementById('oGov').dispatchEvent(new Event('change'));document.getElementById('oAddr').value='شارع البسينه، المحلة الكبرى';return 'filled'})()`);
  await ev(`(()=>{const n=document.querySelectorAll('#pieces .piece').length;for(let i=0;i<n;i++){const p=document.querySelector('#pieces .piece[data-i="'+i+'"]');p.querySelector('[data-size]').click();}return n})()`);
  await sleep(300);
  console.log('PICKS', await ev("JSON.stringify([...document.querySelectorAll('#pieces .piece')].map(p=>p.querySelector('[data-size][aria-pressed=true]')?p.querySelector('[data-size][aria-pressed=true]').dataset.size:null))"));
  await sleep(400);
  await ev("document.getElementById('order').scrollIntoView({block:'start'})");
  await sleep(300);
  console.log('SUMMARY', await ev("document.getElementById('summary').innerText.replace(/\\n/g,' | ')"));
  await shot('v2-order-form-360');
  await ev("document.getElementById('oSend').click()");
  await wait("!document.getElementById('oDone').hidden", 120);
  await sleep(900);
  console.log('RECEIPT', await ev("document.getElementById('oInvoice').innerText.replace(/\\n/g,' | ')"));
  await ev("document.getElementById('oDone').scrollIntoView({block:'start'})");
  await sleep(300);
  await shot('v2-receipt-360');

  /* reviews page */
  await cmd('Page.navigate', { url: base + 'reviews.html' });
  await sleep(1800);
  console.log('REVIEWS EMPTY?', await ev("document.getElementById('empty').hidden"));
  await shot('v2-reviews-360');

  /* policy page */
  await cmd('Page.navigate', { url: base + 'pages/shipping.html' });
  await sleep(1200);
  await shot('v2-policy-360');

  /* desktop */
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, mobile: false, deviceScaleFactor: 1 });
  await cmd('Page.navigate', { url: base + 'index.html' });
  await wait("document.querySelectorAll('#catalog .card').length>0");
  await sleep(800);
  await shot('v2-home-desktop', 1280, 900, 1);
  await cmd('Page.navigate', { url: base + 'product.html' });
  await wait("document.querySelectorAll('#offers .offer').length>0");
  await sleep(900);
  await shot('v2-product-desktop', 1280, 900, 1);

  console.log('ERRORS', JSON.stringify(errors));
  ws.close();
})().catch(e => { console.error(e); process.exit(1); });

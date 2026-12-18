const SHOP_API='https://script.google.com/macros/s/AKfycbwuTycx5OagPzfmwlE4c7TCTlHKKh613zKg4IISZqbHUNnJqVr5Prtj4frl1EBGwQSASA/exec';
(() => {
'use strict';
const SWISS='SWISS', KEY='amwear.cart.v3', OLD='amwear.cart.v2', RECEIPT='amwear.lastReceipt';
const val=(s,k)=>{try{return JSON.parse(s.getItem(k));}catch(e){return null;}};
const put=(s,k,v)=>{try{s.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeImg=v=>{const s=String(v||'');if(/^assets\/img\/[A-Za-z0-9_/.-]+$/.test(s)&&!s.includes('..'))return '/'+s;return /^https:\/\/[^\s<>"']+$/.test(s)?s:'/assets/img/amwear-logo.jpg';};
const fmt=n=>Number(n).toLocaleString('en-US'), money=n=>fmt(n)+' ج';
const swissRef=new URL(location.href).searchParams.get('ref');if(swissRef&&/^[A-Z0-9_-]{2,20}$/i.test(swissRef))try{localStorage.setItem('amwear.ref',swissRef.toUpperCase());}catch(e){}
function ref(){try{return localStorage.getItem('amwear.ref')||'';}catch(e){return '';}}
function setRef(code){var c=String(code||'').trim().toUpperCase();if(!/^[A-Z0-9_-]{2,20}$/.test(c))return false;try{localStorage.setItem('amwear.ref',c);return true;}catch(e){return false;}}
function readCart(){
 const newer=val(localStorage,KEY);if(Array.isArray(newer))return newer.filter(x=>x&&typeof x.code==='string'&&typeof x.size==='string'&&typeof x.color==='string'&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=30);
 const old=val(localStorage,OLD), moved=Array.isArray(old)?old.filter(x=>x&&['L','XL','2XL','3XL'].includes(x.size)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=30).map(x=>({code:SWISS,name:'الترنج السويسري',size:x.size,color:String(x.img||'').includes('-white-')?'أبيض':'أسود',qty:x.qty,img:safeImg(x.img)})):[];
 if(moved.length)writeCart(moved);return moved;
}
function writeCart(lines){const ok=put(localStorage,KEY,lines);if(ok){try{localStorage.removeItem(OLD);}catch(e){}window.dispatchEvent(new Event('shopcart'));}return ok;}
const qty=lines=>lines.reduce((n,x)=>n+x.qty,0);
function add(items){const lines=readCart();if(qty(lines)+qty(items)>30)return false;for(const x of items){const match=lines.find(y=>y.code===x.code&&y.color===x.color&&y.size===x.size);if(match)match.qty+=x.qty;else lines.push(x);}return writeCart(lines);}
const PREVIEW_HOST=/\\.pages\\.dev$/i.test(location.hostname)&&location.hostname!=='amwear.pages.dev';
const WRITE_ACTIONS=['orderV2','order','count','like','comment','submitBuyerComment','addBuyerComment','setCounters','setStatus','adminStock','addAffiliate','setAffRate','delAff','modComment','deleteOrder','moderateBuyerComment','startPromoClock','setProduct','addProduct','uploadImage'];
async function request(action,body,product){
  if(PREVIEW_HOST&&WRITE_ACTIONS.indexOf(action)>=0)throw Error('preview_read_only');const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),25000);try{const res=await fetch(body?SHOP_API:SHOP_API+'?'+new URLSearchParams(product?{action,code:product}:{action}),body?{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},cache:'no-store',signal:ctl.signal,body:JSON.stringify({action,...body})}:{cache:'no-store',signal:ctl.signal});if(!res.ok)throw Error('network');return await res.json();}finally{clearTimeout(timer);}}
let fees={};
function localCatalog(){
  return fetch('data/products.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{
    const list=(d&&Array.isArray(d.products))?d.products.filter(p=>p&&p.code&&p.name&&Number(p.price)>0):[];
    return list.map(p=>({...p,images:(p.images||[]).map(i=>typeof i==='string'?{url:i,color:''}:i),colors:p.colors||[],sizes:p.sizes||[],tiers:(p.tiers||[]).slice().sort((a,b)=>b.min-a.min),stock:Number(p.stock)||0,offline:true}));
  }).catch(()=>[]);
}
async function catalog(){
  let remote=null;
  try{const res=await request('catalog');if(res&&res.ok&&Array.isArray(res.products)){fees=res.deliveryFees||{};applyPromoClock(res.promoEnd);remote=res.products;}}catch(e){}
  const local=await localCatalog();
  if(remote&&remote.length){
    const known=new Set(remote.map(p=>p.code));
    return remote.concat(local.filter(p=>!known.has(p.code)));
  }
  if(local.length)return local;
  if(remote)return remote;
  throw Error('catalog');
}
function fee(zone){const f=fees[zone];return typeof f==='number'&&Number.isFinite(f)&&f>=0?f:null;}
const url=p=>p.code===SWISS?'product.html':'item.html?product='+encodeURIComponent(p.code);
function group(lines,products){
 const m=new Map(products.map(p=>[p.code,p])), counts=new Map();let blocked=false,total=0,saved=0;
 for(const l of lines)counts.set(l.code,(counts.get(l.code)||0)+l.qty);
 const priced=lines.map(l=>{const p=m.get(l.code), count=counts.get(l.code);if(!p||!p.colors.includes(l.color)||!p.sizes.includes(l.size)){blocked=true;return {...l,bad:true};}const t=p.tiers.find(t=>count>=t.min), unit=t?t.price:p.price;const sub=l.qty*unit;total+=sub;saved+=Math.max(0,(p.was-unit)*l.qty);const short=count>p.stock;if(short)blocked=true;return {...l,name:p.name,unit,sub,short};});
 return {priced,total,saved,blocked};
}
function token(){const a=crypto.getRandomValues(new Uint8Array(16));return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');}
const DEVICE='amwear.device', LIKED='amwear.liked', VISIT='amwear.visitSession';
function device(){let d='';try{d=localStorage.getItem(DEVICE)||'';}catch(e){}if(!/^[A-Za-z0-9_-]{6,60}$/.test(d)){d=token();try{localStorage.setItem(DEVICE,d);}catch(e){}}return d;}
const count=metric=>request('count',{metric,device:device()});
const counters=()=>request('counters');
function visitOnce(){try{if(sessionStorage.getItem(VISIT))return;sessionStorage.setItem(VISIT,'1');}catch(e){}count('visit').catch(()=>{});}
function storeReceipt(r){return put(sessionStorage,RECEIPT,r);}
const receipt=()=>val(sessionStorage,RECEIPT);
function receiptLink(r){return 'invoice.html#'+encodeURIComponent(r.orderNo);}
function toggleTheme(btn){if(!btn)return;const root=document.documentElement;const sync=()=>btn.setAttribute('aria-pressed',String(root.dataset.theme==='day'));sync();btn.onclick=()=>{const day=root.dataset.theme!=='day';if(day)root.dataset.theme='day';else delete root.dataset.theme;try{localStorage.setItem('amwear.theme',day?'day':'night');}catch(e){}sync();};}
function reviews(code,section,form){
 if(!section||!form)return;
 const list=section.querySelector('[data-review-list]');
 const refresh=()=>request('buyerComments',undefined,code).then(r=>{
   if(!r.ok||!Array.isArray(r.comments)||!r.comments.length){section.hidden=true;return;}
   list.innerHTML=r.comments.map(c=>`<article><b>${esc(c.name)}</b> <time>${esc(c.date)}</time><p>${esc(c.text)}</p>${c.size||c.color?`<small>${[c.color,c.size].filter(Boolean).map(esc).join(' · ')}</small>`:''}</article>`).join('');
   section.hidden=false;
 }).catch(()=>{});
 refresh();
 let visitor=val(localStorage,'amwear.reviewVisitor');if(!visitor){visitor=token();put(localStorage,'amwear.reviewVisitor',visitor);}
 const msg=form.querySelector('[role=status]');
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button');if(button.disabled)return;button.disabled=true;
 try{const r=await request('submitBuyerComment',{...Object.fromEntries(new FormData(form)),code,visitor});
   if(r.ok){msg.textContent='تعليقك اتحفظ عند المتجر.';form.reset();}
   else msg.textContent=r.error==='rate_limit'?'استنى دقيقة قبل ما تبعت تعليق تاني.':r.error==='no_links'?'اكتب التعليق من غير روابط أو بيانات تواصل.':'متسجلش التعليق. راجع البيانات وحاول تاني.';
 }catch(e){msg.textContent='متسجلش التعليق. جرّب تاني.';}finally{button.disabled=false;}};
}
const DURATION=12*60*60*1000, CLOCK='amwear.promo.v2', COOKIE='amwearPromoClock';
const cutoff=Date.now()-365*86400000, validClock=v=>Number.isFinite(v)&&v>cutoff&&v<=Date.now()+DURATION+60000;
function readClockCookie(){try{const row=document.cookie.split('; ').find(s=>s.startsWith(COOKIE+'='));return row?JSON.parse(decodeURIComponent(row.slice(COOKIE.length+1))):null;}catch(e){return null;}}
const localClock=val(localStorage,CLOCK), cookieClock=readClockCookie();
const personal=[localClock?.personal,cookieClock?.personal].filter(validClock), shared=[localClock?.global,cookieClock?.global].filter(validClock);
let clock={personal:personal.length?Math.min(...personal):Date.now()+DURATION,global:shared.length?Math.max(...shared):0};
function saveClock(){put(localStorage,CLOCK,clock);try{document.cookie=COOKIE+'='+encodeURIComponent(JSON.stringify(clock))+'; Max-Age=31536000; Path='+location.pathname.replace(/[^/]*$/,'')+'; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');}catch(e){}}
saveClock();
function applyPromoClock(end){if(Number.isFinite(end)&&end>clock.global){clock.global=end;saveClock();}paintPromoClock();}
function paintPromoClock(){const el=document.querySelector('[data-promo-clock]');if(!el)return;
 const end=clock.global||clock.personal, diff=end-Date.now(), cycle=diff>0?Math.min(diff,DURATION):DURATION-((-diff)%DURATION);
 const n=Math.ceil(cycle/1000), pad=x=>String(x).padStart(2,'0').replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
 for(const [k,v] of [['h',Math.floor(n/3600)],['m',Math.floor(n%3600/60)],['s',n%60]]){const f=el.querySelector(`[data-clock-${k}]`);const t=pad(v);if(f.textContent!==t)f.textContent=t;}
 el.hidden=false;
}
function showClock(){paintPromoClock();if(!document.querySelector('[data-promo-clock]'))return;setInterval(paintPromoClock,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){paintPromoClock();request('promoClock').then(r=>{if(r.ok)applyPromoClock(r.end);}).catch(()=>{});}});}
function launch(){setTimeout(visitOnce,1200);showClock();const counts=document.querySelectorAll('[data-cart-count]');if(counts.length){const paint=()=>{const n=qty(readCart());counts.forEach(el=>el.textContent=n);};paint();window.addEventListener('shopcart',paint);window.addEventListener('storage',paint);}toggleTheme(document.querySelector('[data-theme-toggle]'));}
window.SHOP={SWISS,esc,safeImg,fmt,money,readCart,writeCart,qty,add,request,catalog,fee,url,group,ref,setRef,token,device,count,counters,visitOnce,storeReceipt,receipt,receiptLink,reviews,launch};
})();

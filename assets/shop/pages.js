(() => {
'use strict';
const S=SHOP,$=x=>document.querySelector(x), E=S.esc,M=S.money;
S.launch();
const pic=(p,i=0)=>S.safeImg(p.images[i]?.url||p.images[0]?.url);
const offer=(p,q)=>p.tiers.find(t=>q>=t.min)?.price??p.price;
const callPage={index:home,item,checkout,invoice};
callPage[document.body.dataset.page]?.();
async function home(){
 const msg=$('#catalogMsg');
 try{const products=await S.catalog();msg.hidden=products.length>0;if(!products.length){msg.textContent='مفيش منتجات ظاهرة دلوقتي.';return;}
 $('#catalog').innerHTML=products.map(p=>`<article class="product"><a class="photo" href="${E(S.url(p))}"><img src="${E(pic(p))}" alt="${E(p.name)}" referrerpolicy="no-referrer"></a><div class="cardbody"><h2>${E(p.name)}</h2><p class="price"><strong>${M(p.price)}</strong>${p.was?`<s>${M(p.was)}</s>`:''}</p><a class="btn" href="${E(S.url(p))}">شوف المنتج</a></div></article>`).join('');
 }catch(e){msg.textContent='تعذر تحميل المنتجات دلوقتي. جرّب تحديث الصفحة.';}
 paintCounters();
 refBox();
}
function refBox(){
 const box=$('#refbox'),toggle=$('#refToggle'),panel=$('#refPanel'),input=$('#refInput'),save=$('#refSave'),msg=$('#refMsg');
 if(!box)return;
 const paint=()=>{const code=S.ref();if(code){msg.className='refbox__msg ok';msg.textContent='كود المسوّق: '+code+' ✓';panel.hidden=true;toggle.setAttribute('aria-expanded','false');}else{msg.className='refbox__msg';msg.textContent='';}};
 paint();
 toggle.onclick=()=>{const open=panel.hidden;panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open)input.focus();};
 save.onclick=async()=>{const code=input.value.trim().toUpperCase();
  if(!/^[A-Z0-9_-]{2,20}$/.test(code)){msg.className='refbox__msg err';msg.textContent='اكتب الكود صح.';return;}
  save.disabled=true;msg.className='refbox__msg';msg.textContent='بنأكد الكود…';
  try{const r=await S.request('affCheck',{code});
   if(r&&r.ok){S.setRef(code);input.value='';paint();}
   else{msg.className='refbox__msg err';msg.textContent='الكود مش موجود. راجع الكود مع الكابتن.';}
  }catch(e){msg.className='refbox__msg err';msg.textContent='مش قادر أوصل للسيرفر. جرّب تاني.';}
  finally{save.disabled=false;}};
}
async function paintCounters(){
 const box=$('#counters');if(!box)return;
 const set=c=>{if(!c)return;for(const [k,v] of [['visits',c.visits],['likes',c.likes],['shares',c.shares],['purchases',c.purchases]]){const el=box.querySelector(`[data-count-${k}]`);if(el)el.textContent=S.fmt(v||0);}};
 const liked=()=>{try{return localStorage.getItem('amwear.liked')==='1';}catch(e){return false;}};
 const mark=v=>{try{if(v)localStorage.setItem('amwear.liked','1');else localStorage.removeItem('amwear.liked');}catch(e){}};
 const like=box.querySelector('#likeBtn'),shareBtn=box.querySelector('#shareSite'),note=box.querySelector('#countersMsg');
 const paintLike=()=>{if(!like)return;like.textContent=liked()?'معجب ✓':'أعجبني';like.disabled=liked();};
 for(let attempt=0;attempt<3;attempt++){try{const r=await S.counters();if(r&&r.ok){set(r.counters);break;}}catch(e){}await new Promise(res=>setTimeout(res,2500));}
 paintLike();
 if(like)like.onclick=async()=>{like.disabled=true;try{const r=await S.count('like');if(r&&r.counters)set(r.counters);if(r&&r.ok)mark(true);}catch(e){}paintLike();};
 if(shareBtn)shareBtn.onclick=async()=>{
  const link=location.origin+location.pathname.replace(/[^/]*$/,'');
  const bump=async text=>{try{const r=await S.count('share');if(r&&r.counters)set(r.counters);}catch(e){}if(note)note.textContent=text;};
  if(navigator.share){try{await navigator.share({title:'AM WEAR',url:link});await bump('اتفتح شير الموبايل.');return;}catch(e){if(e&&e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(link);await bump('اللينك اتنسخ.');}catch(e){if(note)note.textContent='انسخ اللينك من شريط العنوان.';}
 };
}
async function item(){
 const msg=$('#itemMsg'), out=$('#item'), code=String(new URL(location.href).searchParams.get('product')||'').toUpperCase();
 if(code===S.SWISS){location.replace('product.html');return;}
 try{const p=(await S.catalog()).find(x=>x.code===code);if(!p){msg.textContent='المنتج ده مش متاح.';return;}
 document.title=p.name+' | AM WEAR';let image=0, variants=[{color:p.colors[0],size:''}]; const max=Math.min(30,p.stock);
 out.innerHTML=`<div class="page-grid"><section><div class="stage" id="stage"><img id="itemImage" alt="${E(p.name)}" src="${E(pic(p))}" referrerpolicy="no-referrer"></div><div class="thumbs" id="thumbs" aria-label="صور المنتج"></div></section><section class="box"><h1>${E(p.name)}</h1><p class="muted">${E(p.description)}</p><p class="price"><strong id="unit"></strong>${p.was?`<s>${M(p.was)}</s>`:''}</p><p class="accent">${p.stock?`فاضل ${S.fmt(p.stock)} قطعة`:'خلص المخزون'}</p>${p.stock?`<div class="counter"><button class="quiet" id="minus" type="button" aria-label="قلّل الكمية">−</button><span id="quantity">1</span><button class="quiet" id="plus" type="button" aria-label="زوّد الكمية">+</button></div><div id="variants" class="picks"></div><div class="row sum"><span>إجمالي القطع دي</span><strong id="itemTotal"></strong></div><div class="actions"><button class="btn" id="add" type="button">أضف للسلة</button><a class="btn alt" href="checkout.html">راجع السلة</a></div><p id="itemFeedback" role="status" class="msg"></p>`:''}</section></div>`;
 const colorImg=c=>{const ix=p.images.findIndex(i=>i.color===c);return pic(p,Math.max(0,ix));};
 const gallery=i=>{image=(i+p.images.length)%p.images.length;$('#itemImage').src=pic(p,image);$('#thumbs').innerHTML=p.images.map((im,k)=>`<button type="button" data-image="${k}" aria-label="صورة ${k+1}" aria-pressed="${k===image}"><img src="${E(pic(p,k))}" alt="" referrerpolicy="no-referrer"></button>`).join('');};
 const options=(list,v)=>list.map(k=>`<option ${v===k?'selected':''} value="${E(k)}">${E(k)}</option>`).join('');
 const paint=()=>{$('#unit').textContent=M(offer(p,variants.length));if(!p.stock)return;$('#minus').disabled=variants.length<=1;$('#plus').disabled=variants.length>=max;$('#quantity').textContent=variants.length;$('#itemTotal').textContent=M(offer(p,variants.length)*variants.length);$('#variants').innerHTML=variants.map((v,i)=>`<div class="variant"><b>القطعة ${i+1}</b><label><span>اللون <img class="swatch" src="${E(colorImg(v.color))}" alt="" referrerpolicy="no-referrer"></span><select data-i="${i}" data-role="color">${options(p.colors,v.color)}</select></label><label>المقاس<select data-i="${i}" data-role="size"><option value="">اختار المقاس</option>${options(p.sizes,v.size)}</select></label></div>`).join('');};
 gallery(0);paint();$('#thumbs').onclick=e=>{const b=e.target.closest('[data-image]');if(b)gallery(Number(b.dataset.image));};
 const stage=$('#stage');stage.style.touchAction='pan-y pinch-zoom';let start;stage.onpointerdown=e=>{start=[e.clientX,e.clientY];};stage.onpointerup=e=>{if(start){const dx=e.clientX-start[0],dy=e.clientY-start[1];if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5)gallery(image+(dx<0?1:-1));}start=null;};stage.onpointercancel=()=>{start=null;};
 if(p.stock){$('#minus').onclick=()=>{if(variants.length>1){variants.pop();paint();}};$('#plus').onclick=()=>{if(variants.length<max){variants.push({color:p.colors[0],size:''});paint();}};$('#variants').onchange=e=>{const v=variants[Number(e.target.dataset.i)], r=e.target.dataset.role;if(v&&r){v[r]=e.target.value;if(r==='color'){const ix=p.images.findIndex(i=>i.color===v.color);if(ix!==-1)gallery(ix);e.target.parentElement.querySelector('img').src=colorImg(v.color);}}};
 $('#add').onclick=()=>{const f=$('#itemFeedback');if(variants.some(v=>!v.size)){f.textContent='اختار مقاس كل قطعة الأول.';return;}const ok=S.add(variants.map(v=>({code:p.code,name:p.name,...v,qty:1,img:colorImg(v.color)})));f.textContent=ok?'اتضاف للسلة.':'السلة مش قادرة تحفظ قطع أكتر.';};}
 out.insertAdjacentHTML('beforeend',`<section id="itemReviews" class="box" hidden><h2>تعليقات المشترين</h2><div data-review-list></div></section><details class="box"><summary>اكتب تعليقك</summary><form id="itemReviewForm"><label>اسمك<input name="name" minlength="2" maxlength="40" required></label><label>تعليقك<textarea name="text" minlength="5" maxlength="500" required></textarea></label><label hidden>اتركه فاضي<input name="website" tabindex="-1" autocomplete="off"></label><small>تعليقك بيتحفظ عند المتجر ومش بيتنشر تلقائي. من غير روابط أو بيانات تواصل.</small><button class="btn alt" type="submit">أرسل التعليق</button><p role="status"></p></form></details>`);
 S.reviews(p.code,$('#itemReviews'),$('#itemReviewForm'));out.hidden=false;msg.hidden=true;
 }catch(e){console.error(e);msg.textContent='تعذر تحميل المنتج دلوقتي. جرّب تحديث الصفحة.';}
}
function checkout(){
 const MAIN=$('#checkout'),LINES=$('#cartLines'),SUMMARY=$('#cartTotal'),BTN=$('#orderSend'),BUY=$('#buyer'),FEEDBACK=$('#checkoutMsg'),FORM=$('#orderForm'),RETRY=$('#retryCatalog');let list=[],cart=S.readCart(),network=false,pending=false;
 const governors=['المحلة الكبرى','سمنود','طنطا','أبو علي'];
 const soon=new Option('باقي المناطق — قريبًا','');soon.disabled=true;FORM.elements.gov.append(...governors.map(g=>new Option(g,g)),soon);
 const paint=()=>{
  const {priced,total,saved,blocked}=S.group(cart,list);const fee=S.fee(FORM.elements.gov.value), final=fee===null?total:Math.round((total+fee)*100)/100;BUY.hidden=!cart.length;BTN.disabled=pending||blocked||!network||!cart.length||fee===null;SUMMARY.innerHTML=cart.length&&network?`<div class="row"><span>عدد القطع</span><b>${S.qty(cart)}</b></div>${saved?`<div class="row accent"><span>وفّر</span><b>${M(saved)}</b></div>`:''}<div class="row"><span>التوصيل</span><b>${fee===null?"اختار المنطقة":fee===0?"مجاني":M(fee)}</b></div><div class="row"><span>${fee===null?"إجمالي المنتجات":"الإجمالي"}</span><strong>${M(final)}</strong></div>`:'';
  LINES.innerHTML=priced.length?priced.map((l,i)=>`<div class="cartline"><img src="${E(S.safeImg(l.img))}" alt="" referrerpolicy="no-referrer"><div><b>${E(l.name||l.code)}</b><small>${E(l.color)} · <bdi>${E(l.size)}</bdi></small>${network&&(l.bad||l.short)?'<small class="danger">الاختيار أو الكمية مش متاحة.</small>':''}<div class="row"><div class="counter"><button class="quiet" data-act="down" data-row="${i}" type="button" aria-label="تقليل">−</button><span>${l.qty}</span><button class="quiet" data-act="up" data-row="${i}" type="button" aria-label="زيادة" ${S.qty(cart)>=30?'disabled':''}>+</button></div>${network&&!l.bad?`<strong>${M(l.sub)}</strong>`:''}<button class="quiet" data-act="remove" data-row="${i}" type="button">حذف</button></div>${network&&!l.bad?`<small>${M(l.unit)} للقطعة</small>`:''}</div></div>`).join(''):'السلة فاضية. اختار منتج من المتجر.';
 };
 async function refresh(){try{list=await S.catalog();network=true;RETRY.hidden=true;}catch(e){network=false;RETRY.hidden=false;FEEDBACK.textContent='تعذر التأكد من السعر والمخزون. جرّب تحديث الأسعار.';}paint();}
 LINES.onclick=e=>{if(pending)return;const b=e.target.closest('[data-act]');if(!b)return;const i=Number(b.dataset.row),l=cart[i];if(!l)return;if(b.dataset.act==='remove'||(l.qty===1&&b.dataset.act==='down'))cart.splice(i,1);else if(b.dataset.act==='up'&&S.qty(cart)<30)l.qty++;else if(b.dataset.act==='down')l.qty--;S.writeCart(cart);paint();};
 RETRY.onclick=refresh;FORM.elements.gov.onchange=paint;
 FORM.onsubmit=async e=>{e.preventDefault();const result=S.group(cart,list), fee=S.fee(FORM.elements.gov.value);if(fee===null||pending||result.blocked||!network||!cart.length||!governors.includes(FORM.elements.gov.value))return;const data=Object.fromEntries(new FormData(FORM));const items=cart.map(({code,color,size,qty})=>({code,color,size,qty}));const sig=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({items,name:data.name.trim(),phone:data.phone,gov:data.gov,address:data.address.trim()})))),n=>n.toString(16).padStart(2,'0')).join('');if(pending)return;let stored=null;try{stored=JSON.parse(sessionStorage.getItem('amwear.pendingSale'));}catch(e){}const token=stored?.sig===sig?stored.token:S.token();try{sessionStorage.setItem('amwear.pendingSale',JSON.stringify({sig,token}));}catch(e){}
 pending=true;BTN.disabled=true;BTN.textContent='بنأكد الطلب…';FEEDBACK.textContent='';
 try{const reply=await S.request('orderV2',{...data,items,token,expectedTotal:Math.round((result.total+fee)*100)/100,ref:S.ref()});if(!reply.ok){FEEDBACK.textContent=reply.message||'الطلب ما اتسجلش. راجع السلة وحاول تاني.';if(['price_changed','stock','bad_item'].includes(reply.error))await refresh();return;}
 const r=reply.receipt;if(!r||!r.orderNo||!Array.isArray(r.lines))throw Error('missing receipt');const held=S.storeReceipt(r);
 $('#deliveryNotice').textContent=invoiceNotice;$('#saleInvoice').innerHTML=receiptMarkup(r);primeReceipt(r);$('#downloadNow').onclick=()=>downloadReceipt(r);$('#shareNow').onclick=()=>shareReceipt(r);const link=$('#receiptPage');link.href=S.receiptLink(r);link.hidden=!held;
 const wa=`تأكيد طلب AM WEAR\n${r.orderNo}\n${r.lines.map(l=>`${l.product} · ${l.color} · ${l.size} × ${l.qty}`).join('\n')}\nالتوصيل: ${r.delivery===0?'مجاني':M(r.delivery)}\nالإجمالي: ${M(r.total)}`;$('#saleWa').href='https://wa.me/201031441064?text='+encodeURIComponent(wa);
 S.writeCart([]);try{sessionStorage.removeItem('amwear.pendingSale');}catch(e){}FORM.reset();$('#checkoutIntro').hidden=true;MAIN.hidden=true;$('#success').hidden=false;window.scrollTo(0,0);
 }catch(e){FEEDBACK.textContent='الاتصال وقف قبل ما نتأكد. دوس تأكيد تاني بنفس البيانات، ومش هيتكرر نفس الطلب.';}
 finally{pending=false;BTN.textContent='تأكيد الطلب';paint();}
 };
 paint();refresh();
}
function invoice(){
 const form=$('#findInvoice'), msg=$('#invoiceMsg'), box=$('#invoice');
 const render=code=>{const r=S.receipt();if(!r||r.orderNo!==code){box.hidden=true;form.hidden=false;msg.textContent=code?'الفاتورة دي مش موجودة في جلسة الطلب الحالية.':'';return;}
 msg.textContent='';form.hidden=true;box.hidden=false;
 box.innerHTML=receiptMarkup(r)+'<div class="actions"><button id="download" class="btn" type="button">حمّل الفاتورة PNG</button><button id="share" class="btn wa" type="button">شارك على واتساب</button></div>';
 primeReceipt(r);$('#download').onclick=()=>downloadReceipt(r);$('#share').onclick=()=>shareReceipt(r);
 };
 form.onsubmit=e=>{e.preventDefault();render(form.elements.code.value.trim().toUpperCase());};const fromHash=()=>{let hash='';try{hash=decodeURIComponent(location.hash.slice(1));}catch(e){}render(hash.toUpperCase());};window.addEventListener('hashchange',fromHash);fromHash();
}
})();

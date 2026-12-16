(() => {
'use strict';
const E=v=>SHOP.esc(v), M=n=>SHOP.money(n);
const notice='سيتم التواصل معك لتأكيد الأوردر بتاعك، وخلال ٤ أيام عمل يوصلك الأوردر.';
function receiptMarkup(r){return `<div class="receipt-data"><div class="row"><span>كود عملية البيع</span><b dir="ltr">${E(r.orderNo)}</b></div><div class="row"><span>التاريخ والوقت (القاهرة)</span><b dir="ltr">${E(r.date)} ${E(r.time)}</b></div><div class="row"><span>اسم العميل</span><b>${E(r.name)}</b></div><div class="row"><span>التليفون</span><b dir="ltr">${E(r.phone)}</b></div></div><ul class="invoice-rows">${r.lines.map(l=>`<li><div class="row"><b>${E(l.product)}</b><strong>${M(l.total)}</strong></div><small>${E(l.color)} · <bdi>${E(l.size)}</bdi> · ${l.qty} × ${M(l.unit)}</small></li>`).join('')}</ul><div class="row sum"><span>التوصيل</span><b>${r.delivery===0 ? "مجاني" : M(r.delivery)}</b></div><div class="row sum"><span>الإجمالي</span><strong>${M(r.total)}</strong></div>`;}
const W=1190,H=1684,GAP=48;
function sheet(r,lines,num,max,scale){
 const page=document.createElement('canvas');page.width=Math.round(W*scale);page.height=Math.round(H*scale);const c=page.getContext('2d');c.scale(scale,scale);
 const font=(px,weight)=>`${weight} ${px}px 'IBM Plex Sans Arabic', 'Noto Sans Arabic', Arial, sans-serif`;
 const text=(v,x,y,px=30,weight=500,color='#151515',align='right',direction='rtl')=>{c.direction=direction;c.textAlign=align;c.fillStyle=color;c.font=font(px,weight);c.fillText(String(v),x,y);};
 const fit=(v,x,y,width,px=35,weight=700,color='#151515')=>{c.font=font(px,weight);while(px>23&&c.measureText(v).width>width){px--;c.font=font(px,weight);}let s=v;while(s.length>1&&c.measureText(s).width>width)s=s.slice(0,-1);text(s===v?s:s+'…',x,y,px,weight,color);};
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 box(0,0,W,H,'#fff');box(0,0,W,18,'#FCC400');
 text('AM WEAR',72,104,36,700,'#161616','left','ltr');text('فاتورة البيع',1115,117,63,700);
 text(r.orderNo,1115,171,28,700,'#685000','right','ltr');
 box(72,224,1046,194,'#f7f4eb');
 text('اسم العميل',1088,275,28,700,'#504b3e');fit(r.name,1088,326,492,38);text('رقم التليفون',546,275,28,700,'#504b3e');text(r.phone,546,326,36,700,'#151515','right','ltr');
 text('التاريخ والوقت (القاهرة)',1088,381,26,500,'#504b3e');text(`${r.date}   ${r.time}`,546,381,30,700,'#151515','right','ltr');
 box(72,452,1046,50,'#161616');text('المنتج / اللون / المقاس',1090,486,28,700,'#fff');text('الكمية × سعر القطعة',510,486,27,700,'#fff');text('المجموع',100,486,27,700,'#fff','left');
 lines.forEach((l,i)=>{const y=512+i*82;box(72,y,1046,80,i%2?'#faf8f2':'#fff');fit(l.product,1090,y+31,504,33);fit(l.color+'  ·  '+l.size,1090,y+66,470,24,500,'#555044');text(`${l.qty} × ${M(l.unit)}`,510,y+49,30,600);text(M(l.total),100,y+49,31,700,'#151515','left');box(72,y+80,1046,1,'#dfd9c9');});
 if(num===max){const y=535+82*lines.length;box(72,y,1046,86,'#FCC400');text('إجمالي الطلب',1090,y+55,36,700);text(M(r.total),100,y+55,40,700,'#151515','left');text(r.delivery===0?'التوصيل مجاني · الدفع عند الاستلام':`التوصيل ${M(r.delivery)} · الدفع عند الاستلام`,1090,y+130,29,600,'#534b36');}
 fit(notice,1115,1516,1043,31,700,'#423a24');box(72,1542,1046,2,'#dfd9c9');text(`${num} / ${max}`,72,1594,26,600,'#6A6456','left','ltr');text('AM WEAR',1115,1594,27,700,'#413921','right','ltr');
 return page;
}
async function receiptPNG(r){
 if(!r||!Array.isArray(r.lines)||!r.lines.length||r.lines.length>30)throw Error('invalid receipt');
 if(document.fonts){await Promise.race([Promise.all([document.fonts.load('700 32px "IBM Plex Sans Arabic"',notice),document.fonts.load('500 32px "IBM Plex Sans Arabic"',notice)]).catch(()=>{}),new Promise(res=>setTimeout(res,1800))]);}
 const max=Math.ceil(r.lines.length/9),scale=max>2?1.25:max>1?1.6:2,pages=[];
 for(let i=0;i<max;i++)pages.push(sheet(r,r.lines.slice(i*9,(i+1)*9),i+1,max,scale));
 let canvas=pages[0];
 if(pages.length>1){canvas=document.createElement('canvas');canvas.width=Math.round(W*scale);canvas.height=pages.length*Math.round(H*scale)+(pages.length-1)*Math.round(GAP*scale);const g=canvas.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);pages.forEach((p,i)=>g.drawImage(p,0,i*(Math.round(H*scale)+Math.round(GAP*scale))));}
 return new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('png failed')),'image/png'));
}
const fileName=r=>String(r.orderNo||'AMW').replace(/[^a-zA-Z0-9_-]/g,'')+'.png';
let memo={key:'',blob:null,run:null};
function receiptBlob(r){const key=String(r.orderNo||'');if(memo.key===key&&memo.blob)return Promise.resolve(memo.blob);if(memo.key===key&&memo.run)return memo.run;const run=receiptPNG(r).then(b=>{if(memo.key===key)memo.blob=b;return b;},e=>{if(memo.key===key)memo.run=null;throw e;});memo={key,blob:null,run};return run;}
function primeReceipt(r){receiptBlob(r).catch(()=>{});}
async function downloadReceipt(r){try{const blob=await receiptBlob(r),a=document.createElement('a');const u=URL.createObjectURL(blob);a.href=u;a.download=fileName(r);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}catch(e){alert('التحميل ما اكتملش. جرّب تاني.');}}
const STORE_WA='201031441064';
const shareText=r=>`فاتورة AM WEAR\nكود البيعة: ${r.orderNo}\nالإجمالي: ${M(r.total)}`;
const bumpShare=()=>{try{SHOP.count('share').catch(()=>{});}catch(e){}};
function fallbackShare(r){bumpShare();downloadReceipt(r);const a=document.createElement('a');a.href=`https://wa.me/${STORE_WA}?text=`+encodeURIComponent(shareText(r));a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove();}
async function shareReceipt(r){try{const blob=await receiptBlob(r),file=new File([blob],fileName(r),{type:'image/png'}),data={files:[file],text:shareText(r)};if(navigator.canShare&&navigator.canShare(data)){try{await navigator.share(data);bumpShare();return 'shared';}catch(e){if(e&&e.name==='AbortError')return 'canceled';}}fallbackShare(r);return 'fallback';}catch(e){alert('المشاركة ما اكتملتش. جرّب تحمّل الصورة.');return 'error';}}
Object.assign(window,{receiptMarkup,receiptPNG,downloadReceipt,shareReceipt,primeReceipt,invoiceNotice:notice});
})();

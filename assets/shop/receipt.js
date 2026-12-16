(() => {
'use strict';
const E=v=>SHOP.esc(v), M=n=>SHOP.money(n);
const notice='سيتم التواصل معك لتأكيد الأوردر بتاعك، وخلال ٤ أيام عمل يوصلك الأوردر.';
function receiptMarkup(r){return `<div class="receipt-data"><div class="row"><span>كود عملية البيع</span><b dir="ltr">${E(r.orderNo)}</b></div><div class="row"><span>التاريخ والوقت (القاهرة)</span><b dir="ltr">${E(r.date)} ${E(r.time)}</b></div><div class="row"><span>اسم العميل</span><b>${E(r.name)}</b></div><div class="row"><span>التليفون</span><b dir="ltr">${E(r.phone)}</b></div></div><ul class="invoice-rows">${r.lines.map(l=>`<li><div class="row"><b>${E(l.product)}</b><strong>${M(l.total)}</strong></div><small>${E(l.color)} · <bdi>${E(l.size)}</bdi> · ${l.qty} × ${M(l.unit)}</small></li>`).join('')}</ul><div class="row sum"><span>التوصيل</span><b>${r.delivery===0 ? "مجاني" : M(r.delivery)}</b></div><div class="row sum"><span>الإجمالي</span><strong>${M(r.total)}</strong></div>`;}
const W=1190,H=1684, encoder=new TextEncoder();
const bytes=s=>encoder.encode(s);
function jpeg(canvas){return Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.93).split(',')[1]),s=>s.charCodeAt(0));}
function pdf(images){
 const chunks=[],offsets=[0];let len=0;
 const push=value=>{const v=typeof value==='string'?bytes(value):value;chunks.push(v);len+=v.length;};
 const head=id=>{offsets[id]=len;push(`${id} 0 obj\n`);}; const end=()=>push('\nendobj\n');
 push('%PDF-1.4\n');head(1);push('<< /Type /Catalog /Pages 2 0 R >>');end();
 head(2);push(`<< /Type /Pages /Count ${images.length} /Kids [${images.map((_,i)=>`${3+3*i} 0 R`).join(' ')}] >>`);end();
 images.forEach((im,i)=>{const n=3+i*3;head(n);push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Img ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);end();
 head(n+1);push(`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.length} >>\nstream\n`);push(im);push('\nendstream');end();
 const stream='q\n595 0 0 842 0 0 cm\n/Img Do\nQ\n';head(n+2);push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);end();});
 const xref=len;push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);offsets.slice(1).forEach(o=>push(String(o).padStart(10,'0')+' 00000 n \n'));push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);return new Blob(chunks,{type:'application/pdf'});
}
function sheet(r,lines,num,max){
 const page=document.createElement('canvas');page.width=W;page.height=H;const c=page.getContext('2d');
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
 return jpeg(page);
}
async function receiptPDF(r){
 if(!r||!Array.isArray(r.lines)||!r.lines.length||r.lines.length>30)throw Error('invalid receipt');
 if(document.fonts){await Promise.race([Promise.all([document.fonts.load('700 32px "IBM Plex Sans Arabic"',notice),document.fonts.load('500 32px "IBM Plex Sans Arabic"',notice)]).catch(()=>{}),new Promise(res=>setTimeout(res,1800))]);}
 const out=[],max=Math.ceil(r.lines.length/9);for(let i=0;i<max;i++)out.push(sheet(r,r.lines.slice(i*9,(i+1)*9),i+1,max));return pdf(out);
}
async function downloadReceipt(r){try{const blob=await receiptPDF(r), a=document.createElement('a');const u=URL.createObjectURL(blob);a.href=u;a.download=String(r.orderNo).replace(/[^a-zA-Z0-9_-]/g,'')+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}catch(e){alert('التحميل ما اكتملش. جرّب تاني.');}}
Object.assign(window,{receiptMarkup,receiptPDF,downloadReceipt,invoiceNotice:notice});
})();

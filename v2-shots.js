const fs=require('node:fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const [tab]=(await (await fetch('http://127.0.0.1:9534/json/list')).json()).filter(x=>x.type==='page');
const ws=new WebSocket(tab.webSocketDebuggerUrl),pending=new Map();let i=0;
ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id&&pending.has(m.id)){const[a,b]=pending.get(m.id);pending.delete(m.id);m.error?b(new Error(JSON.stringify(m.error))):a(m.result);}};
await new Promise(r=>ws.onopen=r);
const cmd=(m,p={})=>new Promise((r,j)=>{pending.set(++i,[r,j]);ws.send(JSON.stringify({id:i,method:m,params:p}));});
const ev=async e=>{const x=await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(x.exceptionDetails)throw new Error(x.exceptionDetails.exception.description);return x.result.value;};
await cmd('Page.enable');await cmd('Runtime.enable');
const base='http://127.0.0.1:9533/';
const full=async(n,w,mobile)=>{
  await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:900,mobile,deviceScaleFactor:mobile?2:1});
  await sleep(900);
  const h=await ev("document.documentElement.scrollHeight");
  await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:Math.min(h,5200),mobile,deviceScaleFactor:mobile?2:1});
  await sleep(900);
  const b=await cmd('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(`/downloads/preview/${n}.png`,Buffer.from(b.data,'base64'));
  console.log(n,w,h);
};
// home desktop full
await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,mobile:false,deviceScaleFactor:1});
await cmd('Page.navigate',{url:base+'index.html'});await sleep(2800);
await full('v2-home-desktop-full',1280,false);
// home mobile 390 full
await cmd('Page.navigate',{url:base+'index.html'});await sleep(2600);
await full('v2-home-390-full',390,true);
// product mobile 390 full
await cmd('Page.navigate',{url:base+'product.html'});await sleep(2600);
await full('v2-product-390-full',390,true);
// desktop product for reference
await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,mobile:false,deviceScaleFactor:1});
await cmd('Page.navigate',{url:base+'product.html'});await sleep(2400);
await full('v2-product-desktop-full',1280,false);
ws.close();
})().catch(e=>{console.error(e);process.exit(1)});

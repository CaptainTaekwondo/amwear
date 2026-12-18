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
const shot=async(n,w,h,mobile)=>{await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,mobile,deviceScaleFactor:mobile?2:1});await sleep(500);const b=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(`/downloads/preview/${n}.png`,Buffer.from(b.data,'base64'));};
// home full (mobile)
await cmd('Emulation.setDeviceMetricsOverride',{width:360,height:800,mobile:true,deviceScaleFactor:2});
await cmd('Page.navigate',{url:base+'index.html'});await sleep(2600);
const h=await ev("document.documentElement.scrollHeight");
console.log('home height',h);
await shot('v2-home-full-360',360,Math.min(h,2600),true);
// product full
await cmd('Page.navigate',{url:base+'product.html'});await sleep(2600);
const hp=await ev("document.documentElement.scrollHeight");
console.log('product height',hp);
await shot('v2-product-full-360',360,Math.min(hp,3400),true);
// desktop home + product
await shot('v2-home-desktop',1280,1100,false);
await cmd('Page.navigate',{url:base+'product.html'});await sleep(2200);
await shot('v2-product-desktop',1280,1100,false);
ws.close();
})().catch(e=>{console.error(e);process.exit(1)});

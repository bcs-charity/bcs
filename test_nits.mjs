import {spawn} from 'child_process';import fs from 'fs';
const CH=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const proc=spawn(CH,['--disable-gpu','--no-sandbox','--remote-debugging-port=9351','--window-size=390,844','about:blank'],{stdio:'ignore'});
await sleep(1400);
const targets=await (await fetch('http://localhost:9351/json')).json();
const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map();const errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
const send=(method,params={})=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
await send('Runtime.enable');await send('Page.enable');
const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)console.log('EXC',JSON.stringify(r.result.exceptionDetails).slice(0,400));return r.result?.result?.value};
await send('Page.navigate',{url:'http://localhost:8931/possible-2.html#/home'});await sleep(1200);
for(const lang of ['en','ro','gu','pa','ta','ur','pl','ar']){
 const info=await ev(`(async()=>{setLang('${lang}');location.hash='#/home';await new Promise(r=>setTimeout(r,400));window.scrollTo(0,0);
  const lbls=[...document.querySelectorAll('.bottomnav .lbl')].map(e=>({t:e.textContent,w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height),sw:e.scrollWidth,cw:e.clientWidth,lines:Math.round(e.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight))}));
  const hb=document.querySelector('#helpBtn');const hr=hb.getBoundingClientRect();
  const nav=document.querySelector('.bottomnav').getBoundingClientRect();
  return {lang:'${lang}',overflow:document.documentElement.scrollWidth>391,lbls,help:{t:hb.textContent.trim(),w:Math.round(hr.width),h:Math.round(hr.height)},bottomH:Math.round(nav.height)}})()`);
 console.log(JSON.stringify(info));
 if(['ta','ur'].includes(lang)){await sleep(2800);const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.HOME+`/workspace/bcs-possible2/shots/nits-phone-${lang}-home.png`,Buffer.from(shot.result.data,'base64'));}
}
console.log('ERRORS',errors);ws.close();proc.kill();

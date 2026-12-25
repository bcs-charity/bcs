import {spawn} from 'child_process';import fs from 'fs';
const CH=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const proc=spawn(CH,['--disable-gpu','--no-sandbox','--remote-debugging-port=9341','--window-size=390,844','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));await sleep(1500);
const targets=await (await fetch('http://localhost:9341/json')).json();
const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map();const errors=[];const netfail=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}
 if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description||m.params.exceptionDetails.text);
 if(m.method==='Network.loadingFailed')netfail.push(m.params.errorText)};
const send=(method,params={})=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');
const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails));return r.result?.result?.value};
const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('shots/'+name,Buffer.from(r.result.data,'base64'))};
const routes=['home','pathway','services','groups','practical','library','children','ask','journal','remembrance','professionals','ops','about','visitors','visitors/worried','visitors/handbook','visitors/stats','visitors/resources','testpack','poster','cms','formats','formats/bsl','formats/check','search','plan','help','nonexistent-route'];
let report=[];
for(const r of routes){
 await send('Page.navigate',{url:'http://localhost:8932/possible-2.html#/'+r});await sleep(650);
 const info=await ev(`({h1:document.querySelector('h1')?.textContent?.trim().slice(0,80),overflow:document.documentElement.scrollWidth>innerWidth+1,sw:document.documentElement.scrollWidth,iw:innerWidth,links:document.querySelectorAll('a[href]').length,btns:document.querySelectorAll('button').length,imgs:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src.slice(-60)),unlabeled:[...document.querySelectorAll('button')].filter(b=>!b.textContent.trim()&&!b.getAttribute('aria-label')).length,inputsNoLabel:[...document.querySelectorAll('input,select,textarea')].filter(i=>i.type!=='hidden'&&!i.getAttribute('aria-label')&&!i.id||(i.id&&!document.querySelector('label[for="'+i.id+'"]')&&!i.getAttribute('aria-label')&&!i.placeholder)).length,smallTargets:[...document.querySelectorAll('a,button')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&b.height<24}).length})`);
 report.push([r,info]);console.log(r,JSON.stringify(info));
}
// all internal hash links valid?
await send('Page.navigate',{url:'http://localhost:8932/possible-2.html#/home'});await sleep(600);
console.log('HASHLINKS',await ev(`(()=>{const s=new Set();document.querySelectorAll('a[href^="#/"]').forEach(a=>s.add(a.getAttribute('href')));return [...s]})()`));
console.log('EXTLINKS',await ev(`(()=>{const s=new Set();document.querySelectorAll('a[href^="http"]').forEach(a=>s.add(a.href));return [...s]})()`));
// languages
for(const lang of ['en','ro','gu','pa','ta','ur','pl','ar']){
 await ev(`localStorage.setItem('p2_state',JSON.stringify({...JSON.parse(localStorage.getItem('p2_state')||'{}'),lang:'${lang}'}));location.hash='#/home';location.reload()`);await sleep(700);
 console.log('LANG',lang,await ev(`({lang:document.documentElement.lang,dir:document.documentElement.dir,overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelector('h1')?.textContent?.trim().slice(0,60)})`));
}
await ev(`localStorage.setItem('p2_state',JSON.stringify({...JSON.parse(localStorage.getItem('p2_state')||'{}'),lang:'en'}));location.reload()`);await sleep(700);
// fab
console.log('FAB',await ev(`document.getElementById('fabBtn').click();({expanded:document.getElementById('fabBtn').getAttribute('aria-expanded'),items:[...document.querySelectorAll('#fabMenu a,#fabMenu button')].map(e=>e.textContent.trim())})`));
await shot('final-phone-fab.png');
await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
// search
await send('Page.navigate',{url:'http://localhost:8932/possible-2.html#/home'});await sleep(500);
console.log('SEARCHBOX',await ev(`!!document.querySelector('input[type=search],input[placeholder*=earch]')`));
// performance resources
console.log('PERF',await ev(`performance.getEntriesByType('resource').map(r=>[r.name.split('/').pop(),Math.round(r.transferSize/1024)+'KB',Math.round(r.duration)+'ms'])`));
console.log('ERRORS',JSON.stringify(errors.slice(0,20)));
console.log('NETFAIL',JSON.stringify(netfail.slice(0,20)));
await shot('final-phone-home.png');
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:'http://localhost:8932/possible-2.html#/home'});await sleep(700);
console.log('DESKTOP',await ev(`({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelector('h1')?.textContent?.trim()})`));
await shot('final-desktop-home.png');
ws.close();proc.kill();

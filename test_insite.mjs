import {spawn} from 'child_process';import fs from 'fs';
const CH=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(w,h,tag,port,fn){
 const proc=spawn(CH,['--disable-gpu','--no-sandbox',`--remote-debugging-port=${port}`,`--window-size=${w},${h}`,'about:blank'],{stdio:'ignore'});
 await sleep(1400);const t=await (await fetch(`http://localhost:${port}/json`)).json();
 const ws=new WebSocket(t[0].webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const pend=new Map();const errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
 await send('Page.enable');await send('Runtime.enable');
 const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});
  if(r.result?.exceptionDetails)console.log('EXC',JSON.stringify(r.result.exceptionDetails).slice(0,400));return r.result?.result?.value};
 const shot=async name=>{await sleep(500);const r=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(process.env.HOME+'/workspace/bcs-possible2/shots/'+name,Buffer.from(r.result.data,'base64'));console.log('shot',name)};
 await send('Page.navigate',{url:'http://localhost:8931/possible-2.html#/home'});await sleep(2000);
 await fn(ev,shot,send);
 console.log(tag,'errors',errors);ws.close();proc.kill();
}
await run(1280,900,'desktop',9371,async(ev,shot)=>{
 console.log('toggle',await ev(`document.querySelector('.p2-edit-toggle')?.textContent`));
 console.log('on',await ev(`(async()=>{p2SetEditMode(true);await new Promise(r=>setTimeout(r,300));
  const h=document.querySelector('.hero h1');const before=h.getBoundingClientRect().top;
  h.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));await new Promise(r=>setTimeout(r,200));
  return {label:h.getAttribute('aria-label'),chip:document.querySelector('.p2-edit-chip').textContent,
   chipShown:document.querySelector('.p2-edit-chip').style.display,shift:h.getBoundingClientRect().top-before,
   editables:document.querySelectorAll('[data-edit-key]').length}})()`));
 await shot('desktop-edit-hover.png');
 console.log('drawer+publish',await ev(`(async()=>{document.querySelector('.hero h1').click();await new Promise(r=>setTimeout(r,300));
  const ta=document.querySelector('#p2d-summary');ta.value='You do not have to grieve alone. (edited in place)';
  ta.dispatchEvent(new Event('input',{bubbles:true}));
  const preview=document.querySelector('.hero h1').textContent;
  document.querySelector('#p2dPublish').click();await new Promise(r=>setTimeout(r,900));
  return {preview,after:document.querySelector('.hero h1')?.textContent,undo:!!S.cms.undo,
   hist:S.cms.items.find(x=>x.id==='cms-page-hero').history.length}})()`));
 console.log('undo',await ev(`(async()=>{await cmsUndo();await new Promise(r=>setTimeout(r,300));return document.querySelector('.hero h1')?.textContent})()`));
 console.log('group card',await ev(`(async()=>{location.hash='#/groups';await new Promise(r=>setTimeout(r,700));p2Annotate();
  const cards=[...document.querySelectorAll('[data-edit-key^="card-"]')];
  cards[0].querySelector('h3').click();await new Promise(r=>setTimeout(r,300));
  return {cards:cards.length,drawer:document.querySelector('.p2-drawer').classList.contains('on'),
   head:document.querySelector('.p2-drawer .eyebrow')?.textContent}})()`));
 await shot('desktop-edit-drawer.png');
 console.log('esc+off',await ev(`(async()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  await new Promise(r=>setTimeout(r,200));const d=document.querySelector('.p2-drawer').classList.contains('on');
  p2SetEditMode(false);return {drawerAfterEsc:d,bar:document.querySelector('.p2-edit-bar').classList.contains('on'),
   tasks:TEST_TASKS.filter(t=>t.id.startsWith('edit-')).length}})()`));
});
await run(390,844,'phone',9372,async(ev,shot)=>{
 console.log('phone',await ev(`(async()=>{S.cmsRole='Trustee (propose-only)';save();p2SetEditMode(true);
  await new Promise(r=>setTimeout(r,300));document.querySelector('.hero h1').click();
  await new Promise(r=>setTimeout(r,300));
  return {overflow:document.documentElement.scrollWidth>391,drawer:document.querySelector('.p2-drawer').classList.contains('on'),
   publishDisabled:document.querySelector('#p2dPublish')?.disabled,
   bar:document.querySelector('.p2-edit-bar').textContent.includes('Propose-only')}})()`));
 await shot('phone-edit-drawer.png');
 console.log('propose',await ev(`(async()=>{document.querySelector('#p2dPropose').click();await new Promise(r=>setTimeout(r,800));
  return {inbox:S.cms.inbox.length,src:S.cms.inbox[0]?.source}})()`));
});

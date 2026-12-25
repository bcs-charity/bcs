import {spawn} from 'child_process';import fs from 'fs';
const CH=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const proc=spawn(CH,['--disable-gpu','--no-sandbox','--remote-debugging-port=9351','--user-data-dir=/tmp/p2chrome-modes','--window-size=390,844','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let targets;
for(let i=0;i<40;i++){try{targets=await (await fetch('http://127.0.0.1:9351/json')).json();break}catch(e){await sleep(500)}}
const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map();const errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}
 if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description||m.params.exceptionDetails.text)};
const send=(method,params={})=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
await send('Runtime.enable');await send('Page.enable');
const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails));return r.result?.result?.value};
const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('shots/'+name,Buffer.from(r.result.data,'base64'))};
const vis=sel=>ev(`(()=>{const e=document.querySelector('${sel}');return e?getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0:false})()`);

await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await send('Page.navigate',{url:'http://127.0.0.1:8932/possible-2.html?view=prototype#/testpack'});await sleep(1000);
console.log('LABELS',JSON.stringify(await ev(`[...document.querySelectorAll('.tp-mode')].reduce((a,e)=>(a[e.textContent]=(a[e.textContent]||0)+1,a),{})`)));
console.log('START-BUTTONS',JSON.stringify(await ev(`[...document.querySelectorAll('button')].filter(b=>b.textContent.startsWith('Start in')).reduce((a,b)=>(a[b.textContent]=(a[b.textContent]||0)+1,a),{})`)));
await shot('modes-phone-testpack.png');
// public task -> visitor
await ev(`document.querySelector('#task-pathway button').click()`);await sleep(700);
console.log('PUBLIC-TASK',JSON.stringify({hash:await ev(`location.hash`),visitor:await ev(`document.body.classList.contains('view-visitor')`),fab:await vis('.p2-fab'),banner:await vis('.proto'),returnBar:await vis('#testReturn'),returnText:await ev(`document.getElementById('testReturnText').textContent`),protoWords:await ev(`/prototype|dummy|pretend/i.test(document.querySelector('main').innerText)`)}));
await shot('modes-phone-visitor-task.png');
// return -> prototype testpack feedback
await ev(`document.getElementById('testReturnBtn').click()`);await sleep(800);
console.log('RETURN',JSON.stringify({hash:await ev(`location.hash`),visitor:await ev(`document.body.classList.contains('view-visitor')`),returnBar:await vis('#testReturn'),hidden:await ev(`document.getElementById('testReturn').hidden`),session:await ev(`sessionStorage.getItem('p2_testReturn')`),card:await ev(`!!document.getElementById('task-pathway')`)}));
await shot('modes-phone-return-feedback.png');
// visitors task -> visitor clean login
await ev(`document.querySelector('#task-worried button').click()`);await sleep(700);
console.log('VISITORS-TASK',JSON.stringify({hash:await ev(`location.hash`),visitor:await ev(`document.body.classList.contains('view-visitor')`),returnText:await ev(`document.getElementById('testReturnText').textContent`),h1:await ev(`document.querySelector('h1')?.textContent.trim()`)}));
await ev(`document.getElementById('testReturnBtn').click()`);await sleep(700);
// CMS task -> prototype
await ev(`document.querySelector('#task-cms-group-time button').scrollIntoView({block:'center'})`);await sleep(300);
await ev(`document.querySelector('#task-cms-group-time button').click()`);await sleep(900);
console.log('CMS-TASK',JSON.stringify({hash:await ev(`location.hash`),visitor:await ev(`document.body.classList.contains('view-visitor')`),returnText:await ev(`document.getElementById('testReturnText').textContent`)}));
// CMS preview visitor-clean
console.log('CMS-PREVIEW',JSON.stringify(await ev(`(()=>{const p=document.querySelector('.cms-preview');const t=p?p.innerText:'';return{heading:p?.querySelector('h2')?.textContent,bar:p?.querySelector('.cms-device-bar em')?.textContent,hasStatus:/published|draft|review overdue|stale/i.test(t.split('Exactly as')[0]),hasAltCrop:/Alt:|crop|focal/i.test(t),hasTitle:!!document.getElementById('pv-title')}})()`)));
await ev(`document.querySelector('.cms-device').scrollIntoView({block:'center'})`);await sleep(400);
await shot('modes-phone-cms-preview.png');
// live typing updates preview
await ev(`(()=>{const i=document.getElementById('cms-title');i.value='Visitor-clean title test';i.dispatchEvent(new Event('input',{bubbles:true}))})()`);await sleep(200);
console.log('CMS-LIVE-PREVIEW',await ev(`document.getElementById('pv-title')?.textContent`));
await ev(`document.getElementById('testReturnBtn').click()`);await sleep(700);
// persona trustee -> prototype, spouse -> visitor
await ev(`document.querySelector('#persona-trustee button').scrollIntoView({block:'center'})`);await sleep(300);
await ev(`document.querySelector('#persona-trustee button').click()`);await sleep(700);
console.log('TRUSTEE-PERSONA',JSON.stringify({hash:await ev(`location.hash`),visitor:await ev(`document.body.classList.contains('view-visitor')`)}));
await ev(`document.getElementById('testReturnBtn').click()`);await sleep(700);
// in-site editing clean visitor page + editor chrome only
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:'http://127.0.0.1:8932/possible-2.html?view=prototype#/home'});await sleep(1000);
await ev(`document.getElementById('fabBtn').click()`);await sleep(250);
await ev(`document.getElementById('fabEdit').click()`);await sleep(600);
console.log('EDIT-CLEAN',JSON.stringify({banner:await vis('.proto'),strip:await vis('.proto-strip'),fab:await vis('.p2-fab'),viewswitch:await vis('.viewswitch'),editBar:await vis('.p2-edit-bar'),barText:await ev(`document.querySelector('.p2-edit-bar')?.innerText.slice(0,60)`),protoWords:await ev(`/prototype|dummy|pretend/i.test(document.querySelector('main').innerText)`)}));
await shot('modes-desktop-edit-clean.png');
await ev(`document.querySelector('.hero h1').click()`);await sleep(600);
console.log('EDIT-DRAWER',JSON.stringify({drawer:await vis('.p2-drawer'),banner:await vis('.proto'),fab:await vis('.p2-fab')}));
await shot('modes-desktop-edit-drawer.png');
console.log('ERRORS',JSON.stringify(errors));
ws.close();proc.kill();

import {spawn} from 'child_process';import fs from 'fs';
const CH=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const proc=spawn(CH,['--disable-gpu','--no-sandbox','--remote-debugging-port=9349','--user-data-dir=/tmp/p2chrome-motion','--window-size=390,844','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let targets;for(let i=0;i<40;i++){try{targets=await (await fetch('http://127.0.0.1:9349/json')).json();break}catch(e){await sleep(500)}}
const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map();const errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}
 if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description||m.params.exceptionDetails.text)};
const send=(method,params={})=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
await send('Runtime.enable');await send('Page.enable');
const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails));return r.result?.result?.value};
const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('shots/'+name,Buffer.from(r.result.data,'base64'))};
const cs=(sel,prop)=>ev(`(()=>{const e=document.querySelector('${sel}');return e?getComputedStyle(e).${prop}:null})()`);

// phone, motion on: route enter frames
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
await send('Page.navigate',{url:'http://127.0.0.1:8932/possible-2.html?view=visitor#/home'});await sleep(900);
console.log('HOME',JSON.stringify({routeClass:await ev(`document.querySelector('main').className`),anim:await cs('main','animationName'),dur:await cs('main','animationDuration'),overflow:await ev(`document.documentElement.scrollWidth>innerWidth+1`)}));
await ev(`location.hash='#/groups'`);await sleep(60);await shot('motion-phone-route-mid.png');
console.log('ROUTE-MID',JSON.stringify({opacity:await cs('main','opacity'),transform:await cs('main','transform')}));
await sleep(400);await shot('motion-phone-groups.png');
// FAB expand (prototype)
await ev(`location.hash='#/home'`);await sleep(400);
await ev(`document.getElementById('vsProto').click()`);await sleep(400);
await ev(`document.getElementById('fabBtn').click()`);await sleep(60);await shot('motion-phone-fab-mid.png');
console.log('FAB',JSON.stringify({hidden:await ev(`document.getElementById('fabMenu').hidden`),anim:await cs('#fabMenu','animationName'),expanded:await ev(`document.getElementById('fabBtn').getAttribute('aria-expanded')`)}));
await sleep(300);await shot('motion-phone-fab.png');
await ev(`document.getElementById('fabBtn').click()`);
// sheet + motion toggle off
await ev(`document.getElementById('formatBtn').click()`);await sleep(80);await shot('motion-phone-sheet-mid.png');
console.log('SHEET',JSON.stringify({anim:await cs('.sheet .box','animationName'),toggle:await ev(`document.getElementById('motionT')?.textContent`),pressed:await ev(`document.getElementById('motionT')?.getAttribute('aria-pressed')`)}));
await sleep(350);await shot('motion-phone-format.png');
await ev(`document.getElementById('motionT').click()`);await sleep(150);
console.log('MOTION-OFF',JSON.stringify({bodyClass:await ev(`document.body.className`),pressed:await ev(`document.getElementById('motionT').getAttribute('aria-pressed')`),toastAnim:await cs('.toast','animationName'),stored:await ev(`JSON.parse(localStorage.getItem('p2_state')||'{}').motionOff`)}));
await shot('motion-phone-off-toast.png');
await ev(`closeSheet()`);
// pathway progress with motion off, then on
await ev(`location.hash='#/pathway'`);await sleep(400);
console.log('PATHWAY-OFF',JSON.stringify({bar:await ev(`document.querySelector('.progress')?.getAttribute('aria-valuenow')`),trans:await cs('.progress i','transitionDuration'),routeAnim:await cs('main','animationName')}));
await ev(`document.querySelector('.chip').click()`);await sleep(500);
console.log('PATHWAY-ANSWERED',JSON.stringify({bar:await ev(`document.querySelector('.progress')?.getAttribute('aria-valuenow')`),width:await ev(`document.querySelector('.progress i')?.style.width`)}));
await shot('motion-phone-pathway.png');
// candle: unlit still, lit flickers (motion back on first)
await ev(`S.motionOff=false;save();applyMotion();location.hash='#/remembrance'`);await sleep(500);
console.log('CANDLE-UNLIT',JSON.stringify({anim:await cs('.flame','animationName'),opacity:await cs('.flame','opacity')}));
await shot('motion-phone-candle-unlit.png');
await ev(`document.getElementById('candleWrap').scrollIntoView({block:'center'})`);await sleep(300);await ev(`document.getElementById('candleGo').click()`);await sleep(700);
console.log('CANDLE-LIT',JSON.stringify({lit:await ev(`document.getElementById('candleWrap').classList.contains('lit')`),anim:await cs('.flame','animationName'),dur:await cs('.flame','animationDuration'),opacity:await cs('.flame','opacity')}));
await shot('motion-phone-candle-lit.png');
// system reduced motion
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
await send('Page.navigate',{url:'http://127.0.0.1:8932/possible-2.html?view=visitor#/remembrance'});await sleep(700);
await ev(`document.getElementById('candleGo')?.click()`);await sleep(200);
console.log('REDUCED',JSON.stringify({routeAnim:await cs('main','animationName'),flameAnim:await cs('.flame','animationName'),cardTrans:await cs('.card','transitionDuration')}));
await ev(`document.getElementById('formatBtn').click()`);await sleep(300);
console.log('REDUCED-TOGGLE',JSON.stringify({disabled:await ev(`document.getElementById('motionT')?.disabled`),pressed:await ev(`document.getElementById('motionT')?.getAttribute('aria-pressed')`),title:await ev(`document.getElementById('motionT')?.title`)}));
await shot('motion-phone-reduced-format.png');
// desktop hover lift + drawer
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:'http://127.0.0.1:8932/possible-2.html?view=prototype#/home'});await sleep(900);
await ev(`document.querySelector('.door').scrollIntoView({block:'center'})`);await sleep(400);
console.log('POINTER',JSON.stringify({hover:await ev(`matchMedia('(hover:hover)').matches`),fine:await ev(`matchMedia('(pointer:fine)').matches`)}));
const door=await ev(`(()=>{const e=document.querySelector('.door');const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+Math.min(60,r.height/2)}})()`);
await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:door.x,y:door.y});await sleep(450);
console.log('HOVER',JSON.stringify({transform:await cs('.door','transform'),shadow:await cs('.door','boxShadow')}));
await shot('motion-desktop-hover.png');
await ev(`document.getElementById('fabBtn').click()`);await sleep(250);
await ev(`document.getElementById('fabEdit').click()`);await sleep(400);
await ev(`document.querySelector('main h1')?.click()`);await sleep(80);await shot('motion-desktop-drawer-mid.png');
console.log('DRAWER',JSON.stringify({on:await ev(`document.querySelector('.p2-drawer')?.classList.contains('on')`),anim:await ev(`(()=>{const e=document.querySelector('.p2-drawer');return e?getComputedStyle(e).animationName:null})()`)}));
await sleep(400);await shot('motion-desktop-drawer.png');
console.log('ERRORS',JSON.stringify(errors));
ws.close();proc.kill();

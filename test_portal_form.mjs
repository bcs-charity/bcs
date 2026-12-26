// Portal callback form: structured choices must arrive in English for the office,
// free text stays original with an office translate link, language written in prominent,
// adjacent English-only/no-translators warning and bilingual-adult question (Dave-approved 26 Dec).
// Shorter top banner (Dave-approved 26 Dec): exact English, all languages, full-website link preserved.
import {spawn} from 'child_process';import fs from 'fs';import http from 'http';import path from 'path';
const root=fs.existsSync(process.cwd()+'/languages.html')?process.cwd():process.env.HOME+'/workspace/bcs-possible2';
const server=http.createServer((req,res)=>{const f=path.join(root,decodeURIComponent(req.url.split('#')[0].split('?')[0]));fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':'application/octet-stream'});res.end(d)}})});
await new Promise(r=>server.listen(8947,r));
const CH=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const proc=spawn(CH,['--disable-gpu','--no-sandbox','--remote-debugging-port=9347','--window-size=390,844','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));await sleep(1500);
const targets=await (await fetch('http://localhost:9347/json')).json();
const ws=new WebSocket(targets[0].webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map();const errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
const send=(method,params={})=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
await send('Runtime.enable');await send('Page.enable');
const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails));return r.result?.result?.value};
const EN={en:'English',ro:'Romanian',gu:'Gujarati',pa:'Punjabi',ta:'Tamil',ur:'Urdu',pl:'Polish',ar:'Arabic'};
let fail=0;
for(const lang of Object.keys(EN)){
  await send('Page.navigate',{url:`http://localhost:8947/languages.html#${lang}`});await sleep(700);
  const out=await ev(`(()=>{const f=document.getElementById('f');
    f.elements.name.value='Test Person';f.elements.phone.value='07000000000';
    f.elements.help.selectedIndex=2;f.elements.time.selectedIndex=0;
    f.elements.safe.selectedIndex=1;f.elements.bilingual.selectedIndex=0;f.elements.who.selectedIndex=1;
f.elements.msg.value='FREE TEXT ORIGINAL ${lang}';
    const url=buildCallbackMailto(new FormData(f));
    const u=new URL(url);
    return {subject:u.searchParams.get('subject'),body:u.searchParams.get('body'),
      langValue:f.elements.language.value,noCheckbox:!f.elements.interpreter,pageText:document.body.innerText,overflow:document.documentElement.scrollWidth>391,
      selects:[...f.querySelectorAll('select')].map(s=>s.name+':'+s.value),timeOptions:[...f.elements.time.options].map(o=>o.value+'='+o.textContent),
      adjacent:(()=>{const lab=f.elements.language.closest('label');const warn=lab.nextElementSibling;const bil=warn&&warn.nextElementSibling;
        return !!(lab.querySelector('strong')&&lab.querySelector('strong').textContent.trim().length>3
          &&warn&&warn.getAttribute('role')==='note'&&warn.textContent.trim().length>20
          &&bil&&bil.querySelector('select[name=bilingual]'));})(),
      labelText:f.elements.language.closest('label').querySelector('strong').textContent.trim(),
      topText:document.querySelector('.honesty p').textContent.trim(),
      topHref:document.querySelector('.honesty a').href,
      topLinkText:document.querySelector('.honesty a').textContent.trim()};})()`);
  const checks={
    langValueEnglish:out.langValue===EN[lang],
    subjectProminent:out.subject.includes('LANGUAGE WRITTEN IN: '+EN[lang])&&!out.subject.includes('PREFERRED')&&!out.subject.toLowerCase().includes('interpreter'),
    bodyHeadline:out.body.startsWith('*** LANGUAGE WRITTEN IN: '+EN[lang])&&out.body.includes('Language you are writing in: '+EN[lang])&&out.body.includes('Bilingual adult will help translate: Yes')&&!out.body.includes('Preferred language'),
    helpEnglish:out.body.includes('Help wanted: A visiting volunteer'),
    timeEnglish:out.body.includes('Best time to call: Morning'),
    safeEnglish:out.body.includes('Safe to leave a message: No'),
    whoEnglish:out.body.includes('Who has died (category): Spouse or partner'),
    noTranslators:out.body.includes('Our support service is in English. We do not have translators.')&&!out.body.toLowerCase().includes('interpreter requested'),
    freeOriginal:out.body.includes('FREE TEXT ORIGINAL '+lang)&&out.body.includes('not translated'),
    translateLink:out.body.includes('https://translate.google.com/?sl='+lang+'&tl=en'),
    labelRenamed:!out.pageText.includes('Preferred language')&&out.selects.some(x=>x.startsWith('bilingual:Yes')),
    adjacentWarnBilingual:out.adjacent===true,
    englishLabel:lang!=='en'||out.labelText==='Language you are writing in',
    topBannerShort:out.topText.length>40&&out.topText.length<280&&out.topHref==='https://bereavementcareandsupport.co.uk/'&&out.topLinkText.length>3,
    topBannerEnglish:lang!=='en'||out.topText==='Draft translation, not yet checked by a native speaker. Our support is in English only and we do not provide translators. Please use our full English website for everything else.',
    topBannerNoSorry:!out.topText.startsWith('Sorry'),
    noOverflow:!out.overflow,noCheckbox:out.noCheckbox,noEvening:out.timeOptions.length===3&&out.timeOptions.map(x=>x.split('=')[0]).join('|')==='Morning|Afternoon|Any time during office hours'};
  const bad=Object.entries(checks).filter(([,v])=>!v).map(([k])=>k);
  console.log(lang,bad.length?'FAIL '+bad.join(','):'ok',out.selects.join(' '));
  if(bad.length){fail++;console.log(out.subject);console.log(out.body);console.log('TOP:',JSON.stringify(out.topText),out.topHref,out.topLinkText)}
  if(lang==='ur'){
    await ev(`(()=>{const f=document.getElementById('f');f.reset();f.scrollIntoView()})()`);await sleep(400);
    const shot=await send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(root+'/shots/portal-form-english-choices-ur.png',Buffer.from(shot.result.data,'base64'));
  }
}
console.log('page errors',errors);
ws.close();proc.kill();server.close();
process.exit(fail||errors.length?1:0);

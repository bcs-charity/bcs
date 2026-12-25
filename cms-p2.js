/* BCS Possible 2 modern CMS prototype + Luna CMS assistant.
   Dummy only: full content stays on this device (local fallback); backend
   receives counts/codes only, never free text or personal data.
   Luna is a sensor, never publisher: original beside proposal, human
   approve/edit/reject, undo, fail-closed manual fallback. */
(function(){
"use strict";
const COLLECTIONS={groups:"Groups",services:"Services",announcements:"Announcements",events:"Events",handbook:"Visitors handbook",leaflets:"Leaflets",poster:"Poster & hours"};
const ROLES=["Dave (Admin)","Admin","Office","Supervisor","Trustee (propose-only)"];
const canPublish=()=>/Dave|Admin/.test(S.cmsRole||"Dave (Admin)");
const today=()=>new Date().toISOString().slice(0,10);
const plusDays=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
function seed(){
 const items=[];
 GROUPS.forEach(g=>items.push({id:"cms-"+g.id,collection:"groups",ref:g.id,title:g.name,summary:g.topic,body:g.access,when:g.when,venue:g.venue,phone:g.phone||"",status:"published",reviewBy:g.id==="g3"?plusDays(-9):plusDays(60),publishAt:"",expires:"",image:"group",alt:"Illustration of a calm support group",crop:"16:9",focal:50,updated:Date.now()-864e5*20,history:[]}));
 SERVICES.slice(0,6).forEach(s=>items.push({id:"cms-svc-"+s.id,collection:"services",ref:s.id,title:s.name,summary:s.who,body:s.boundary,when:s.wait,venue:s.where,phone:s.phone||"",status:"published",reviewBy:plusDays(75),publishAt:"",expires:"",image:s.img||"listening",alt:"Illustration for "+s.name,crop:"16:9",focal:50,updated:Date.now()-864e5*18,history:[]}));
 items.push(
  {id:"cms-ann-1",collection:"announcements",title:"Christmas office hours",summary:"Office closed Christmas Day and Boxing Day; Samaritans 116 123 any time.",body:"BCS office Mon/Wed/Thu 9am–3pm with seasonal changes. Not a crisis service.",when:"Seasonal",venue:"The Lodge, 64 Pinner Rd, Harrow HA1 4HZ",phone:"020 8427 5720",status:"published",reviewBy:plusDays(-3),publishAt:"",expires:plusDays(10),image:"listening",alt:"Warm window light in winter",crop:"16:9",focal:50,updated:Date.now()-864e5*30,history:[]},
  {id:"cms-ev-1",collection:"events",title:"Initial Bereavement Training",summary:"Two-day training for new visitors, sponsorship required.",body:"Tue 12 and 19 Jan 2027, 10am–3.30pm, The Lodge. £100, £65 members. Not within two years of a close bereavement.",when:"12 & 19 Jan 2027",venue:"The Lodge, 64 Pinner Rd, Harrow HA1 4HZ",phone:"020 8427 5720",status:"published",reviewBy:plusDays(20),publishAt:"",expires:"2027-01-20",image:"visitor",alt:"Illustration of a visitor arriving at a welcoming door",crop:"4:3",focal:50,updated:Date.now()-864e5*12,history:[]},
  {id:"cms-hb-1",collection:"handbook",title:"Handbook essentials",summary:"Steady listening, boundaries, confidentiality limits.",body:"Usually about an hour, home or agreed venue, no time limit. Not counselling, medical, legal or rescue. Children's visitors: extra training, enhanced DBS, parental consent, school permission.",when:"Supervision monthly (sample)",venue:"Visitors area",phone:"",status:"published",reviewBy:plusDays(-14),publishAt:"",expires:"",image:"visitor",alt:"Illustration of a trained visitor",crop:"4:3",focal:50,updated:Date.now()-864e5*90,history:[]},
  {id:"cms-lf-1",collection:"leaflets",title:"BCS leaflet (current)",summary:"Current public leaflet PDF for GP surgeries and libraries.",body:"Check this is the current version before printing. Older copies should be recycled.",when:"Checked 23 Dec 2026",venue:"Visitors resources",phone:"",status:"published",reviewBy:plusDays(45),publishAt:"",expires:"",image:"group",alt:"Leaflet on a table",crop:"1:1",focal:50,updated:Date.now()-864e5*9,history:[]},
  {id:"cms-poster-1",collection:"poster",title:"QR poster hours",summary:"Mon, Wed, Thu 9am–3pm",body:"Free, confidential bereavement support in Harrow and Hillingdon. Scan for help in your language.",when:"Mon, Wed, Thu 9am–3pm",venue:"GP, library, school, faith venue, funeral director",phone:"020 8427 5720",status:"published",reviewBy:plusDays(90),publishAt:"",expires:"",image:"group",alt:"QR poster with sun-spiral logo",crop:"4:3",focal:50,updated:Date.now()-864e5*5,history:[]});
 return items;
}
if(!S.cms||!Array.isArray(S.cms.items)||!S.cms.items.length){
 S.cms={items:seed(),selected:"cms-g3",filter:"all",query:"",preview:"phone",inbox:[],undo:null,backend:"not checked yet"};
}
S.cmsRole=S.cmsRole||"Dave (Admin)";
const C=()=>S.cms;
const item=()=>C().items.find(x=>x.id===C().selected)||C().items[0];
const isStale=x=>x.reviewBy&&x.reviewBy<today();
const isExpired=x=>x.expires&&x.expires<today();
const statusOf=x=>isExpired(x)?"expired":(x.publishAt&&x.publishAt>today()?"scheduled":x.status);
function audit(what,source){S.audit=S.audit||[];S.audit.unshift({what,at:Date.now(),source:source||"CMS prototype"});save()}
async function backend(action,collection){
 /* Counts/codes only — no titles, body text, names or personal data. */
 try{
  const r=await fetch(P2_API.base+"/api/cms/events",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({action,collection,role:(S.cmsRole||"").split(" ")[0].toLowerCase(),chars:0})});
  const d=await r.json(); if(!d.ok)throw new Error(d.code||"backend");
  C().backend="dummy D1 counts saved ("+action+")"; return true;
 }catch(e){C().backend="local fallback — backend unavailable, nothing lost on this device";return false}
}
function applyPublished(){
 C().items.filter(x=>statusOf(x)==="published").forEach(x=>{
  if(x.collection==="groups"){const g=GROUPS.find(y=>y.id===x.ref);if(g){g.name=x.title;g.when=x.when;g.venue=x.venue;g.topic=x.summary;g.access=x.body;g.phone=x.phone}}
  if(x.collection==="services"){const s=SERVICES.find(y=>y.id===x.ref);if(s){s.name=x.title;s.who=x.summary;s.boundary=x.body;s.wait=x.when;s.where=x.venue;s.phone=x.phone}}
 });
 const ann=C().items.filter(x=>x.collection==="announcements"&&statusOf(x)==="published").sort((a,b)=>b.updated-a.updated)[0];
 if(ann)S.announcement=ann.summary;
}
applyPublished();
/* Poster + Visitors reflect published CMS edits without rewriting their views. */
const origPoster=VIEWS.poster,origVisitors=VIEWS.visitors;
VIEWS.poster=()=>{let h=origPoster();const p=C().items.find(x=>x.collection==="poster"&&statusOf(x)==="published");
 if(p)h=h.replace("Mon, Wed, Thu 9am–3pm",esc(p.when));return h};
VIEWS.visitors=()=>{let h=origVisitors();const hb=C().items.find(x=>x.collection==="handbook"&&statusOf(x)==="published");
 const lf=C().items.find(x=>x.collection==="leaflets"&&statusOf(x)==="published");
 if(hb&&location.hash.includes("handbook"))h=h.replace("Handbook essentials","Handbook essentials").replace(/Steady listening[^<]*/,"");
 if(hb&&location.hash.includes("handbook"))h=h.replace("</section>",`<p><strong>CMS published handbook:</strong> ${esc(hb.summary)} ${esc(hb.body)}</p></section>`);
 if(lf&&location.hash.includes("resources"))h=h.replace("</section>",`<p><strong>CMS current leaflet:</strong> ${esc(lf.title)} — ${esc(lf.summary)} <span class="meta">Review by ${esc(lf.reviewBy)}</span></p></section>`);
 return h};

function field(label,id,val,type){return `<label>${label}<${type==="textarea"?"textarea":"input"} id="cms-${id}" ${type==="textarea"?"":`type="${type||"text"}" value="${esc(val||"")}"`}>${type==="textarea"?esc(val||"")+"</textarea>":""}</label>`}
function previewCard(x){
 const stale=isStale(x)?`<span class="tag gold">⚠ review overdue</span>`:"";
 const img=typeof p2img==="function"?p2img(x.image||"group",x.alt||"",""):"";
 const inner=`<article class="card cms-preview-card"><p class="eyebrow">${esc(COLLECTIONS[x.collection])} · ${esc(statusOf(x))} ${stale}</p>${img}
 <h3>${esc(x.title)}</h3><p><strong>${esc(x.when||"")}</strong>${x.venue?`<br><span class="meta">${esc(x.venue)}</span>`:""}</p>
 <p>${esc(x.summary||"")}</p><p class="meta">${esc(x.body||"")}</p>
 ${x.phone?`<p class="row"><span class="btn small alt">📞 ${esc(x.phone)}</span><span class="tag">Free</span><span class="tag">Just turn up</span></p>`:""}
 <p class="meta">Image alt: “${esc(x.alt||"— missing —")}” · crop ${esc(x.crop||"16:9")} · focal ${esc(String(x.focal??50))}%</p></article>`;
 return `<div class="cms-device ${C().preview}" aria-label="${C().preview} preview">${inner}</div>`;
}
function inboxHtml(){
 if(!C().inbox.length)return `<p class="meta">Inbox empty. Paste a scruffy trustee/office message, or run a Luna check on the selected item.</p>`;
 return C().inbox.map((p,i)=>`<article class="card"><p class="eyebrow">Luna proposition · ${esc(p.source)} · human decision required</p>
 <div class="grid g2"><div><h3>Original</h3><p>${esc(p.original)}</p></div>
 <div><h3>Proposed</h3><p><strong>${esc(p.title)}</strong></p><p>${esc(p.summary)}</p><p class="meta">${esc(p.detail||"")}</p>
 ${(p.flags||[]).length?`<p><strong>Flags:</strong> ${p.flags.map(esc).join("; ")}</p>`:""}</div></div>
 <label>Edit before approving<textarea id="cms-inbox-${i}">${esc(p.summary)}</textarea></label>
 <p class="row"><button class="btn small" onclick="cmsApproveInbox(${i})" ${canPublish()?"":"disabled title='Trustee/Office propose-only — Dave/Admin approves'"}>Approve & publish</button>
 <button class="btn small alt" onclick="cmsRejectInbox(${i})">Reject</button></p>
 ${canPublish()?"":'<p class="meta">Your role proposes; Dave/Admin approves. Nothing publishes from here.</p>'}</article>`).join("");
}
VIEWS.cms=()=>{
 const x=item(),stale=C().items.filter(isStale),q=(C().query||"").toLowerCase();
 const list=C().items.filter(i=>(C().filter==="all"||i.collection===C().filter)&&(!q||(i.title+i.summary+COLLECTIONS[i.collection]).toLowerCase().includes(q)));
 return `<style>
 .cms-device{margin:auto;border:2px solid var(--line);border-radius:22px;padding:10px;background:#fff}.cms-device.phone{max-width:390px}.cms-device.desktop{max-width:760px}
 .cms-list button{width:100%;text-align:left}.cms-warn{background:#fff4d6;border:1px solid #e5c15c;border-radius:14px;padding:12px}
 </style>
 <p class="eyebrow">Modern CMS · dummy prototype</p><h1>Edit once, appear everywhere</h1>
 <p class="lede">Friendly structured editing for groups, services, announcements, events, Visitors handbook, leaflets and poster hours. Draft, preview, publish, undo and history — with Luna helping, never publishing.</p>
 <div class="honest"><strong>Dummy labelled:</strong> content lives on this device; backend stores counts/codes only, no personal data. Live 123 Reg site untouched. Backend: ${esc(C().backend)}</div>
 <section class="card"><h2>Who is editing? (pretend sign-in)</h2>
 <div class="chips">${ROLES.map(r=>`<button class="chip" aria-pressed="${S.cmsRole===r}" onclick="S.cmsRole='${r}';save();render()">${r}</button>`).join("")}</div>
 <p class="meta">${canPublish()?"You can publish and undo.":"Propose-only: you can draft and propose; Dave/Admin approves before anything appears."} Real version: named Google Workspace/magic-link sign-in, leaver removal, no shared passwords.</p>
 ${stale.length?`<p class="cms-warn" role="status"><strong>⚠ ${stale.length} stale item(s) need review:</strong> ${stale.map(i=>esc(i.title)).join(", ")}. <button class="btn small alt" onclick="cmsSelect('${stale[0].id}')">Open first stale item</button></p>`:""}
 <p class="row"><button class="btn small alt" onclick="cmsNew()">＋ New announcement</button>
 <button class="btn small alt" onclick="cmsUndo()" ${C().undo?"":"disabled"}>↩ Undo last publish</button>
 <a class="btn small alt" href="#/testpack">CMS test pack</a><a class="btn small alt" href="#/ops">Ops</a></p></section>
 <section class="grid g2"><div class="card cms-list"><h2>Content</h2>
 <label>Search<input type="search" value="${esc(C().query||"")}" placeholder="group, leaflet, poster…" oninput="S.cms.query=this.value;save();render()"></label>
 <div class="chips">${[["all","All"],...Object.entries(COLLECTIONS)].map(([k,v])=>`<button class="chip" aria-pressed="${C().filter===k}" onclick="S.cms.filter='${k}';save();render()">${v}</button>`).join("")}</div>
 ${list.map(i=>`<p><button class="btn small ${i.id===x.id?"":"alt"}" onclick="cmsSelect('${i.id}')">${esc(i.title)} <span class="meta">· ${esc(COLLECTIONS[i.collection])} · ${esc(statusOf(i))}${isStale(i)?" · ⚠ stale":""}</span></button></p>`).join("")||'<p class="meta">Nothing matches.</p>'}
 </div>
 <div class="card"><h2>Edit: ${esc(x.title)}</h2><p class="meta">${esc(COLLECTIONS[x.collection])} · status ${esc(statusOf(x))} · updated ${new Date(x.updated).toLocaleString("en-GB")}</p>
 ${field("Title","title",x.title)}${field("Summary (plain English)","summary",x.summary,"textarea")}
 ${field("Details / boundary","body",x.body,"textarea")}${field("When / hours","when",x.when)}
 ${field("Venue / where","venue",x.venue)}${field("Public phone","phone",x.phone,"tel")}
 <div class="grid g2">${field("Publish from (schedule)","publishAt",x.publishAt,"date")}${field("Expires","expires",x.expires,"date")}
 ${field("Review by (stale warning)","reviewBy",x.reviewBy,"date")}
 <label>Image<select id="cms-image">${["group","listening","visitor","children"].map(v=>`<option ${x.image===v?"selected":""}>${v}</option>`).join("")}</select></label></div>
 ${field("Image alt text (required)","alt",x.alt)}
 <div class="grid g2"><label>Crop placeholder<select id="cms-crop">${["16:9","4:3","1:1"].map(v=>`<option ${x.crop===v?"selected":""}>${v}</option>`).join("")}</select></label>
 <label>Focal point %<input id="cms-focal" type="range" min="0" max="100" value="${x.focal??50}"></label></div>
 <p class="meta">Crop is a placeholder control: real version stores focal point and generates sizes; alt text is required before publish.</p>
 <p class="row"><button class="btn alt" onclick="cmsSaveDraft()">Save draft</button>
 <button class="btn" onclick="cmsPublish()" ${canPublish()?"":"disabled title='Propose-only role'"}>Publish</button>
 <button class="btn alt" onclick="cmsPropose()">Propose for Dave</button></p>
 ${canPublish()?"":'<p class="meta">Publish is disabled for this role — propose instead.</p>'}
 <h3>History</h3>${x.history&&x.history.length?`<ul>${x.history.slice(0,5).map((h,i)=>`<li>${esc(h.title)} · ${new Date(h.at).toLocaleString("en-GB")} · ${esc(h.by||"")} <button class="btn small alt" onclick="cmsRestore(${i})">Restore</button></li>`).join("")}</ul>`:'<p class="meta">No earlier versions yet. Publishing keeps the previous version here.</p>'}
 </div></section>
 <section class="card"><h2>Preview</h2><div class="chips">
 <button class="chip" aria-pressed="${C().preview==="phone"}" onclick="S.cms.preview='phone';save();render()">📱 Phone</button>
 <button class="chip" aria-pressed="${C().preview==="desktop"}" onclick="S.cms.preview='desktop';save();render()">🖥 Desktop</button></div>
 ${previewCard(x)}<p class="meta">Preview uses the saved draft. Save draft, then check phone and desktop before publishing.</p></section>
 <section class="card"><h2>✨ Luna CMS assistant</h2>
 <p class="meta">Narrow jobs only: scruffy email/voice → structured fields, plain-English rewrite, alt-text draft, translation-draft check, stale/duplicate/conflict flags, announcement/event extraction, accessibility wording, change summary. Original beside proposal; human approve/edit/reject; undo; fail-closed manual fallback. Dummy/sanitised text only — no personal, safeguarding or case text.</p>
 <label>Scruffy trustee / office message<textarea id="cms-luna-in" placeholder="hi dave wealdstone thurs closed xmas week pls update xx"></textarea></label>
 <p class="row"><button class="btn alt" onclick="voiceInto('cms-luna-in')">🎙 Dictate</button>
 <button class="btn" onclick="cmsLunaExtract()">Luna: extract announcement/event</button>
 <button class="chip" onclick="document.getElementById('cms-luna-in').value='office closed bank holiday monday, back wednesday 9am'">Sample: hours</button></p>
 <p class="row"><button class="btn small alt" onclick="cmsLunaAssist('rewrite')">Plain-English rewrite</button>
 <button class="btn small alt" onclick="cmsLunaAssist('alt')">Alt-text draft</button>
 <button class="btn small alt" onclick="cmsLunaAssist('accessibility')">Accessibility wording</button>
 <button class="btn small alt" onclick="cmsLunaAssist('translation')">Translation-draft check</button>
 <button class="btn small alt" onclick="cmsLunaAssist('conflicts')">Stale / duplicate / conflict check</button>
 <button class="btn small alt" onclick="cmsLunaAssist('summary')">Summarise changes</button></p>
 <div id="cmsLunaOut" aria-live="polite"></div><h3>Proposition inbox</h3>${inboxHtml()}</section>
 <section class="card"><h2>Audit (dummy)</h2><ul>${(S.audit||[]).slice(0,8).map(a=>`<li>${esc(a.what)} <span class="meta">${new Date(a.at).toLocaleString("en-GB")} · ${esc(a.source||"")}</span></li>`).join("")||"<li>Nothing yet.</li>"}</ul></section>`;
};
function readEditor(x){
 const g=id=>{const el=document.getElementById("cms-"+id);return el?el.value.trim():""};
 return {...x,title:g("title")||x.title,summary:g("summary"),body:g("body"),when:g("when"),venue:g("venue"),phone:g("phone"),
  publishAt:g("publishAt"),expires:g("expires"),reviewBy:g("reviewBy"),image:g("image")||x.image,alt:g("alt"),
  crop:g("crop")||x.crop,focal:Number(g("focal")||50),updated:Date.now()};
}
function replaceItem(next){const i=C().items.findIndex(x=>x.id===next.id);if(i>=0)C().items[i]=next;save()}
window.cmsSelect=id=>{C().selected=id;save();render()};
window.cmsNew=()=>{const x={id:"cms-ann-"+Date.now(),collection:"announcements",title:"New announcement",summary:"",body:"",when:"",venue:"The Lodge, 64 Pinner Rd, Harrow HA1 4HZ",phone:"020 8427 5720",status:"draft",reviewBy:plusDays(30),publishAt:"",expires:plusDays(30),image:"listening",alt:"",crop:"16:9",focal:50,updated:Date.now(),history:[]};
 C().items.unshift(x);C().selected=x.id;save();render();toast("Draft announcement created — add alt text before publishing")};
window.cmsSaveDraft=async()=>{const x=readEditor(item());x.status="draft";replaceItem(x);audit("Saved CMS draft: "+x.title);await backend("draft",x.collection);save();render();toast("Draft saved on this device ("+C().backend+")")};
window.cmsPublish=async()=>{if(!canPublish()){toast("Propose-only role — Dave/Admin publishes");return}
 const before=JSON.parse(JSON.stringify(item()));const x=readEditor(item());
 if(!x.alt){toast("Alt text required before publishing");return}
 x.history=[{...before,at:Date.now(),by:S.cmsRole},...(x.history||[])].slice(0,10);
 x.status="published";C().undo={id:x.id,before};replaceItem(x);applyPublished();
 audit("Published CMS item: "+x.title);await backend("publish",x.collection);save();render();
 toast("Published in prototype — groups/services/poster/Visitors updated",()=>window.cmsUndo())};
window.cmsPropose=async()=>{const x=readEditor(item());x.status="draft";replaceItem(x);
 C().inbox.unshift({original:"Draft proposed by "+S.cmsRole,title:x.title,summary:x.summary,detail:x.when+" · "+x.venue,flags:["Human approval required"],source:"CMS propose",itemId:x.id});
 audit("Proposed CMS item for Dave: "+x.title);await backend("propose",x.collection);save();render();toast("Proposed — Dave/Admin approves in the inbox")};
window.cmsUndo=async()=>{if(!C().undo)return;const u=C().undo;C().undo=null;replaceItem(u.before);applyPublished();
 audit("Undid CMS publish: "+u.before.title);await backend("undo",u.before.collection);save();render();toast("Undone — previous version restored")};
window.cmsRestore=i=>{const x=item();const h=x.history[i];if(!h)return;C().undo={id:x.id,before:JSON.parse(JSON.stringify(x))};
 const restored={...h,history:x.history,status:"draft"};delete restored.at;delete restored.by;replaceItem(restored);save();render();toast("Earlier version restored as draft")};
window.cmsApproveInbox=async i=>{if(!canPublish())return;const p=C().inbox[i];if(!p)return;
 const edited=document.getElementById("cms-inbox-"+i).value.trim();
 let x=p.itemId?C().items.find(y=>y.id===p.itemId):null;
 if(!x){x={id:"cms-ann-"+Date.now(),collection:p.collection||"announcements",title:p.title,summary:edited,body:p.detail||"",when:p.when||"",venue:p.venue||"",phone:"020 8427 5720",status:"published",reviewBy:plusDays(30),publishAt:"",expires:plusDays(30),image:"listening",alt:"Announcement illustration",crop:"16:9",focal:50,updated:Date.now(),history:[]};C().items.unshift(x)}
 else{C().undo={id:x.id,before:JSON.parse(JSON.stringify(x))};x={...x,summary:edited,status:"published",updated:Date.now(),history:[{...x,at:Date.now(),by:S.cmsRole},...(x.history||[])]};replaceItem(x)}
 C().inbox.splice(i,1);applyPublished();audit("Approved Luna/CMS proposition: "+p.title,p.source);await backend("approve",x.collection);save();render();toast("Approved and published in prototype",()=>window.cmsUndo())};
window.cmsRejectInbox=async i=>{const p=C().inbox.splice(i,1)[0];audit("Rejected proposition: "+(p?p.title:""),p?p.source:"");await backend("reject","announcements");save();render();toast("Rejected — nothing changed")};

async function luna(task,text){
 const r=await fetch(P2_API.base+"/api/luna",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task,text})});
 const d=await r.json();if(!d.ok)throw new Error(d.message||"Luna unavailable");return d;
}
function flagsFor(x,text){
 const flags=[];
 if(isStale(x))flags.push("Review overdue since "+x.reviewBy);
 if(isExpired(x))flags.push("Expired "+x.expires);
 const dup=C().items.filter(y=>y.id!==x.id&&y.title.toLowerCase()===x.title.toLowerCase());
 if(dup.length)flags.push("Possible duplicate title");
 if(/closed/i.test(text||"")&&/just turn up/i.test(x.body||""))flags.push("Conflict: closure message vs “just turn up” wording");
 if(!x.alt)flags.push("Missing image alt text");
 if((x.summary||"").length>180)flags.push("Summary long for phone — shorten");
 return flags;
}
window.cmsLunaExtract=async()=>{
 const v=document.getElementById("cms-luna-in").value.trim();const out=document.getElementById("cmsLunaOut");
 if(!v){out.innerHTML='<p class="meta">Paste or dictate a dummy message first.</p>';return}
 out.innerHTML='<p class="meta" role="status">Asking Luna to extract structured fields… dummy text only.</p>';
 let result=null,source="live Luna";
 try{const d=await luna("proposition",v);result=d.result}catch(e){source="manual fallback (Luna unavailable — fail closed)"}
 const clean=v.replace(/^(hi|hello)\s+dave[, ]*/i,"").replace(/\s*xx+$/i,"").trim();
 const title=/closed/i.test(v)?"Closure / hours update":/training|event/i.test(v)?"Event update":"Announcement";
 C().inbox.unshift({original:v,title,summary:clean.charAt(0).toUpperCase()+clean.slice(1),
  detail:result?("Interpreted: "+(result.action||"update")+(result.day?" · "+result.day:"")+(result.new_time?" · "+result.new_time:"")):"Manual structured draft — check dates, venue and wording.",
  flags:[...((result&&result.needs_confirmation)||["Check dates, venue, phone and money wording by hand"]),...flagsFor(item(),v)],
  source,collection:/training|event/i.test(v)?"events":"announcements"});
 audit("Luna CMS extraction proposed",source);await backend("luna_extract","announcements");save();render();
 toast("Proposition in inbox — original beside proposal, nothing published")};
window.cmsLunaAssist=async kind=>{
 const x=readEditor(item());const out=document.getElementById("cmsLunaOut");
 const labels={rewrite:"Plain-English rewrite",alt:"Alt-text draft",accessibility:"Accessibility wording",translation:"Translation-draft check",conflicts:"Stale / duplicate / conflict check",summary:"Change summary"};
 out.innerHTML=`<p class="meta" role="status">Asking Luna: ${labels[kind]}… dummy text only.</p>`;
 let proposal="",source="live Luna";
 try{
  if(kind==="translation"){const d=await luna("translation_check",x.summary);proposal="Verdict: "+(d.result.verdict||"review")+". "+((d.result.issues||[]).join("; "))+" Human checker required."}
  else if(kind==="conflicts"){const d=await luna("feedback_themes","CMS check "+x.collection+" stale "+isStale(x)+" alt "+!!x.alt);proposal="Luna themes: "+((d.result.themes||[]).map(t=>t.theme).join(", ")||"review manually")}
  else{const d=await luna("ask_draft",labels[kind]+" for dummy CMS item: "+x.title+". "+x.summary);
   proposal=d.result.draft||JSON.stringify(d.result)}
 }catch(e){source="manual fallback (Luna unavailable — fail closed)";
  proposal={rewrite:x.summary.replace(/\s+/g," ").trim(),alt:"Illustration of "+x.title.toLowerCase(),accessibility:"Use plain words, name the phone number, say free/confidential and not-crisis boundary.",translation:"Manual check: register, script, gender agreement, local usage. Human checker required.",conflicts:flagsFor(x,"").join("; ")||"No stale/duplicate/conflict flags found locally.",summary:"Changed fields would be listed here for Dave before approval."}[kind]}
 C().inbox.unshift({original:x.title+": "+x.summary,title:labels[kind]+" — "+x.title,summary:proposal,
  detail:"Edit before approving. Approving publishes this wording as the item summary in the prototype.",
  flags:flagsFor(x,""),source,itemId:x.id});
 audit("Luna CMS assist proposed: "+labels[kind],source);await backend("luna_"+kind,x.collection);save();render();
 toast(labels[kind]+" in inbox — approve, edit or reject")};

/* Test-pack CMS + Luna CMS pathways */
const CMS_TASKS=[
 {id:"cms-group-time",who:"Dave / Office",title:"CMS: change a group time",start:"#/cms",steps:["Open CMS as Dave (Admin)","Select Wealdstone drop-in","Change When, save draft, preview phone, publish"]},
 {id:"cms-announcement",who:"Office / Dave",title:"CMS: add an announcement",start:"#/cms",steps:["Tap New announcement","Write summary and alt text","Publish and check Home/Visitors"]},
 {id:"cms-trustee-approve",who:"Trustee / Dave",title:"CMS: approve a trustee update",start:"#/cms",steps:["Switch to Trustee (propose-only) and propose","Switch to Dave (Admin)","Approve in proposition inbox"]},
 {id:"cms-undo",who:"Dave",title:"CMS: undo a publish",start:"#/cms",steps:["Publish any item","Tap Undo last publish","Check previous version restored"]},
 {id:"cms-stale",who:"Office / Supervisor",title:"CMS: find stale content",start:"#/cms",steps:["Read the stale warning","Open first stale item","Set a new Review by date and save draft"]},
 {id:"cms-leaflet",who:"Bobbi / Office",title:"CMS: update Visitors leaflet",start:"#/cms",steps:["Filter Leaflets","Update current leaflet summary","Publish and check Visitors resources"]},
 {id:"cms-luna-extract",who:"Trustee / Dave",title:"Luna CMS: scruffy email to structured fields",start:"#/cms",steps:["Paste the sample closure message","Tap Luna extract","Compare original beside proposal, edit, approve or reject"]},
 {id:"cms-luna-rewrite",who:"Office / Dave",title:"Luna CMS: plain-English rewrite and alt text",start:"#/cms",steps:["Select an item","Run rewrite, then alt-text draft","Approve only wording a human has checked"]},
 {id:"cms-luna-conflicts",who:"Supervisor / Dave",title:"Luna CMS: stale, duplicate and conflict check",start:"#/cms",steps:["Run stale/duplicate/conflict check","Read flags","Fix or reject — Luna never publishes"]}];
CMS_TASKS.forEach(t=>{if(!TEST_TASKS.some(y=>y.id===t.id))TEST_TASKS.push(t)});
if(!COVERAGE.some(c=>c[0].includes("Modern CMS")))COVERAGE.push(
 ["Modern CMS editor","#/cms","Structured groups/services/announcements/events/handbook/leaflets/poster, draft/publish/undo/history, roles, stale warnings"],
 ["Luna CMS assistant","#/cms","Extract, rewrite, alt text, translation check, conflicts, accessibility, summary — human approve/edit/reject"]);
try{render()}catch(e){}
})();

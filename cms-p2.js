/* BCS Possible modern CMS prototype + Luna CMS assistant.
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
  const r=await fetch(P2_API.base+"/api/cms/events",{method:"POST",headers:{"Content-Type":"application/json",...(window.P2_AUTH?P2_AUTH.headers():{})},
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
 /* Visitor-clean publish preview: exactly what a visitor sees.
    Status, stale, review dates, alt/crop/focal stay in editor chrome. */
 const img=typeof p2img==="function"?p2img(x.image||"group",x.alt||"",""):"";
 const inner=`<article class="cms-pcard" aria-label="Visitor view preview">${img}
 <h3 id="pv-title">${esc(x.title)}</h3>${x.when?`<p class="cms-pcard-when" id="pv-when">${esc(x.when)}</p>`:""}${x.venue?`<p class="meta" id="pv-venue">${esc(x.venue)}</p>`:""}
 <p id="pv-summary">${esc(x.summary||"")}</p>${x.body?`<p class="meta" id="pv-body">${esc(x.body)}</p>`:""}
 ${x.phone?`<p class="row"><span class="btn small alt" id="pv-phone">📞 ${esc(x.phone)}</span>${x.collection==="groups"?'<span class="tag">Free</span><span class="tag">Just turn up</span>':""}</p>`:""}</article>`;
 return `<div class="cms-device ${C().preview}" aria-label="Visitor view ${C().preview} preview"><div class="cms-device-bar"><span></span><span></span><span></span><em>Visitor view · ${C().preview==="phone"?"Phone":"Desktop"}</em></div>${inner}</div>`;
}
/* Live visitor preview while typing in the editor */
document.addEventListener("input",e=>{
 const map={"cms-title":"pv-title","cms-summary":"pv-summary","cms-body":"pv-body","cms-when":"pv-when","cms-venue":"pv-venue"};
 const target=map[e.target.id];if(target){const el=document.getElementById(target);if(el)el.textContent=e.target.value}
 if(e.target.id==="cms-phone"){const el=document.getElementById("pv-phone");if(el)el.textContent="📞 "+e.target.value}
 if(e.target.id==="cms-image"&&window.P2_IMG&&P2_IMG[e.target.value]){const img=document.querySelector(".cms-pcard img[data-p2img]");if(img)img.src=P2_IMG[e.target.value]}
 if(e.target.id==="cms-alt"){const img=document.querySelector(".cms-pcard img[data-p2img]");if(img)img.alt=e.target.value}
});
function inboxHtml(){
 if(!C().inbox.length)return `<div class="cms-empty"><strong>Inbox empty</strong><p>Paste a scruffy trustee or office message, or run a Luna check on the selected item. Proposals land here for a human decision.</p></div>`;
 return C().inbox.map((p,i)=>`<article class="cms-prop">
 <div class="cms-prop-head"><span class="cms-prop-badge">✨ Luna proposition</span><span class="meta">${esc(p.source)} · human decision required</span></div>
 <div class="cms-prop-grid">
  <div class="cms-prop-pane orig"><h4>Original</h4><p>${esc(p.original)}</p></div>
  <div class="cms-prop-pane prop"><h4>Proposed</h4><p><strong>${esc(p.title)}</strong></p><p>${esc(p.summary)}</p>${p.detail?`<p class="meta">${esc(p.detail)}</p>`:""}
  ${(p.flags||[]).length?`<ul class="cms-flags">${p.flags.map(f=>`<li>⚠ ${esc(f)}</li>`).join("")}</ul>`:""}</div>
 </div>
 <label class="cms-field">Edit before approving<textarea id="cms-inbox-${i}">${esc(p.summary)}</textarea></label>
 <div class="cms-actions">
  <button class="btn" onclick="cmsApproveInbox(${i})" ${canPublish()?"":"disabled title='Trustee/Office propose-only — Dave/Admin approves'"}>Approve &amp; publish</button>
  <button class="btn alt" onclick="cmsRejectInbox(${i})">Reject</button>
  ${canPublish()?"":'<span class="meta">Your role proposes; Dave/Admin approves. Nothing publishes from here.</span>'}
 </div></article>`).join("");
}
VIEWS.cms=()=>{
 const x=item(),stale=C().items.filter(isStale),q=(C().query||"").toLowerCase();
 const list=C().items.filter(i=>(C().filter==="all"||i.collection===C().filter)&&(!q||(i.title+i.summary+COLLECTIONS[i.collection]).toLowerCase().includes(q)));
 const count=k=>k==="all"?C().items.length:C().items.filter(i=>i.collection===k).length;
 const dot=i=>isStale(i)?"stale":statusOf(i)==="published"?"live":statusOf(i)==="draft"?"draft":"sched";
 return `<style>
 .cmsx{--panel:#fffdf8;--soft:#f3efe3;font-size:.97rem}
 .cmsx section{margin:0}.cmsx h1{font-size:1.9rem;margin:.1em 0 .25em}.cmsx h2{font-family:system-ui,sans-serif;font-size:1.02rem;letter-spacing:.01em;color:var(--ink);margin:0}
 .cmsx .btn{border-radius:11px;padding:11px 17px;min-height:44px;font-size:.94rem}
 .cmsx .btn.alt{border-color:#cfc7ad;color:var(--ink);background:#fff}
 .cmsx .btn.small{padding:8px 13px;min-height:38px;font-size:.88rem}
 .cms-head{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;justify-content:space-between;margin:2px 0 14px}
 .cms-head p.sub{color:var(--muted);max-width:62ch;margin:0}
 .cms-status{display:flex;flex-wrap:wrap;gap:7px}
 .cms-status span{background:#fff;border:1px solid var(--line);border-radius:999px;padding:5px 12px;font-size:.82rem;font-weight:700;color:var(--green)}
 .cms-status span.warn{color:#7a5510;background:#fdf3d7;border-color:#ecd9ae}
 .cms-panel{background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:20px;box-shadow:0 6px 22px rgba(36,53,43,.06)}
 .cms-panel-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;margin-bottom:12px}
 .cms-panel-head .meta{font-size:.84rem;text-align:right}
 .cms-stale{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;background:#fdf3d7;border:1px solid #e8cf8f;border-radius:14px;padding:11px 15px;margin-bottom:14px;font-size:.93rem}
 .cms-stale strong{color:#7a5510}.cms-stale .btn{margin-left:auto}
 .cms-toolbar{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;padding:13px 16px;margin-bottom:16px}
 .cms-roles{display:flex;gap:3px;background:var(--sage2);border:1px solid var(--sage);border-radius:13px;padding:4px;overflow-x:auto;scrollbar-width:none;max-width:100%}
 .cms-roles .chip{border:0;background:transparent;border-radius:10px;padding:8px 13px;min-height:40px;font-size:.9rem;white-space:nowrap;color:var(--muted)}
 .cms-roles .chip[aria-pressed="true"]{background:#fff;color:var(--green);box-shadow:0 2px 8px rgba(36,53,43,.14)}
 .cms-toolbar .acts{display:flex;flex-wrap:wrap;gap:8px;margin-left:auto}
 .cms-grid{display:grid;gap:16px;align-items:start}
 .cms-side{padding:16px}
 .cms-side input[type=search]{padding:10px 13px;border-radius:11px;font-size:.94rem}
 .cms-collections{display:flex;gap:6px;overflow-x:auto;padding:12px 0 4px;scrollbar-width:none}
 .cms-collections button{flex:none;display:inline-flex;gap:7px;align-items:center;border:1px solid var(--line);background:#fff;border-radius:999px;padding:7px 12px;font-size:.87rem;font-weight:700;color:var(--muted)}
 .cms-collections button[aria-pressed="true"]{background:var(--green);border-color:var(--green);color:#fff}
 .cms-collections button i{font-style:normal;font-size:.76rem;background:var(--sage2);color:var(--green);border-radius:999px;padding:1px 7px}
 .cms-collections button[aria-pressed="true"] i{background:rgba(255,255,255,.22);color:#fff}
 .cms-items{display:grid;gap:4px;margin-top:10px;max-height:290px;overflow:auto;padding-right:2px}
 .cms-item{display:flex;gap:10px;align-items:flex-start;text-align:left;width:100%;background:transparent;border:1px solid transparent;border-radius:13px;padding:10px 11px}
 .cms-item:hover{background:var(--soft)}
 .cms-item.on{background:var(--sage2);border-color:var(--sage)}
 .cms-item .dot2{flex:none;width:9px;height:9px;border-radius:50%;margin-top:7px;background:#b9c4bb}
 .cms-item .dot2.live{background:#2e9e62}.cms-item .dot2.stale{background:#d9a521}.cms-item .dot2.draft{background:#9a6414}.cms-item .dot2.sched{background:#5b3a5e}
 .cms-item b{display:block;font-size:.94rem;line-height:1.35;color:var(--ink)}
 .cms-item small{display:block;color:var(--muted);font-size:.8rem;margin-top:2px}
 .cms-item .stale-tag{color:#7a5510;font-weight:800}
 .cms-editor-head{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:flex-start;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:6px}
 .cms-editor-head h2{font-family:Georgia,serif;font-size:1.45rem;color:var(--green);line-height:1.2}
 .cms-editor-head .meta{font-size:.85rem}
 .cms-pill{display:inline-block;border-radius:999px;padding:3px 11px;font-size:.8rem;font-weight:800;background:var(--sage2);color:var(--green);border:1px solid var(--sage)}
 .cms-pill.amber{background:#fdf3d7;color:#7a5510;border-color:#ecd9ae}
 .cmsx fieldset{border:0;border-top:1px solid var(--line);margin:18px 0 0;padding:14px 0 0}
 .cmsx fieldset:first-of-type{border-top:0;margin-top:8px}
 .cmsx legend{font-size:.78rem;font-weight:800;letter-spacing:.11em;text-transform:uppercase;color:var(--gold);padding:0}
 .cmsx label{font-size:.88rem;font-weight:700;margin:12px 0 0;color:#3c4f43}
 .cmsx input,.cmsx select,.cmsx textarea{margin-top:5px;padding:10px 13px;border:1.5px solid #d8d0ba;border-radius:11px;font-size:.95rem;background:#fff}
 .cmsx textarea{min-height:84px;line-height:1.5}
 .cmsx input:focus,.cmsx select:focus,.cmsx textarea:focus{border-color:var(--green2);outline:2px solid var(--sage)}
 .cms-2col{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
 .cms-actions{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin-top:18px}
 .cms-editor-actions{position:sticky;bottom:78px;background:rgba(255,253,248,.96);backdrop-filter:blur(6px);border:1px solid var(--line);border-radius:15px;padding:11px 13px;box-shadow:0 8px 24px rgba(36,53,43,.12);z-index:5}
 .cms-editor-actions .spacer{flex:1}
 .cms-history{margin-top:20px;border-top:1px solid var(--line);padding-top:14px}
 .cms-history ul,.cms-audit ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:7px;font-size:.9rem}
 .cms-history li,.cms-audit li{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between;background:var(--soft);border-radius:11px;padding:8px 12px}
 .cms-preview{padding:16px}
 .cms-seg{display:inline-flex;gap:3px;background:var(--sage2);border:1px solid var(--sage);border-radius:12px;padding:4px}
 .cms-seg .chip{border:0;background:transparent;border-radius:9px;padding:7px 13px;min-height:38px;font-size:.9rem;color:var(--muted)}
 .cms-seg .chip[aria-pressed="true"]{background:#fff;color:var(--green);box-shadow:0 2px 8px rgba(36,53,43,.14)}
 .cms-device{margin:14px auto 0;border:1.5px solid #d8d0ba;border-radius:24px;padding:10px;background:var(--cream)}
 .cms-device.phone{max-width:350px}.cms-device.desktop{max-width:none}
 .cms-device-bar{display:flex;align-items:center;gap:6px;padding:2px 6px 10px}
 .cms-device-bar span{width:9px;height:9px;border-radius:50%;background:#cfc7ad}
 .cms-device-bar em{font-style:normal;font-size:.78rem;font-weight:700;color:var(--muted);margin-left:6px;letter-spacing:.06em;text-transform:uppercase}
 .cms-pcard{background:#fff;border:1px solid var(--line);border-radius:17px;padding:17px}
 .cms-pcard img.thumb{width:100%;height:132px;object-fit:cover;border-radius:12px;margin:8px 0 12px}
 .cms-pcard-kicker{font-size:.76rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--gold);margin:0}
 .cms-pcard h3{font-size:1.3rem;margin:.25em 0 .35em}
 .cms-pcard-when{font-weight:800;color:var(--green);margin:.2em 0}
 .cms-pcard-foot{font-size:.8rem;color:var(--muted);border-top:1px dashed var(--line);padding-top:9px;margin-bottom:0}
 .cms-luna{margin-top:16px}
 .cms-luna-grid{display:grid;gap:20px;align-items:start}
 .cms-assist{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:14px}
 .cms-assist button{text-align:left;background:#fff;border:1.5px solid var(--line);border-radius:13px;padding:11px 13px;font-weight:700;font-size:.9rem;color:var(--ink)}
 .cms-assist button:hover{border-color:var(--green2);background:var(--sage2)}
 .cms-assist button small{display:block;font-weight:500;color:var(--muted);font-size:.8rem;margin-top:2px}
 .cms-empty{border:1.5px dashed #cfc7ad;border-radius:16px;padding:20px;text-align:center;color:var(--muted)}
 .cms-empty strong{color:var(--green);font-family:Georgia,serif;font-size:1.1rem}
 .cms-empty p{margin:.4em 0 0;font-size:.92rem}
 .cms-prop{border:1px solid var(--line);border-radius:17px;padding:17px;background:#fff;margin-bottom:14px}
 .cms-prop-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
 .cms-prop-badge{background:var(--plum);color:#fff;border-radius:999px;padding:4px 12px;font-size:.82rem;font-weight:800}
 .cms-prop-grid{display:grid;gap:12px}
 .cms-prop-pane{border-radius:13px;padding:13px 15px;font-size:.94rem}
 .cms-prop-pane h4{margin:0 0 6px;font-size:.76rem;letter-spacing:.11em;text-transform:uppercase}
 .cms-prop-pane.orig{background:var(--soft)}.cms-prop-pane.orig h4{color:var(--muted)}
 .cms-prop-pane.prop{background:var(--sage2)}.cms-prop-pane.prop h4{color:var(--green)}
 .cms-prop-pane p{margin:.3em 0}
 .cms-flags{list-style:none;margin:9px 0 0;padding:0;display:grid;gap:4px;font-size:.87rem;color:#7a5510;font-weight:700}
 .cms-audit{margin-top:16px;padding:16px 20px}
 @media(min-width:900px){
  .cms-grid{grid-template-columns:252px minmax(0,1fr) 308px;gap:14px}
  .cms-side{position:sticky;top:158px}.cms-items{max-height:52vh}
  .cms-collections{flex-direction:column;overflow:visible;align-items:stretch}
  .cms-collections button{justify-content:space-between;border-radius:11px;padding:9px 12px}
  .cms-preview{position:sticky;top:158px}
  .cms-editor-actions{bottom:16px}
  .cms-luna-grid{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr)}
  .cms-prop-grid{grid-template-columns:1fr 1fr}
 }
 @media(min-width:900px) and (max-width:1140px){
  .cms-grid{grid-template-columns:248px minmax(0,1fr)}
  .cms-preview{grid-column:1/-1;position:static}
 }
 @media(max-width:640px){
  .cmsx h1{font-size:1.6rem}.cms-panel{padding:16px;border-radius:17px}
  .cms-2col{grid-template-columns:1fr}
  .cms-toolbar{align-items:stretch}.cms-roles{width:100%}
  .cms-stale .btn{margin-left:0}
  .cms-editor-actions .btn{flex:1;justify-content:center}
 }
 </style>
 <div class="cmsx">
 <header class="cms-head">
  <div><p class="eyebrow">Modern CMS · dummy prototype</p>
  <h1>Content studio</h1>
  <p class="sub">Edit once, appear everywhere — groups, services, announcements, events, Visitors handbook, leaflets and poster hours. Luna helps, never publishes.</p></div>
  <div class="cms-status"><span>Dummy data · on this device</span><span>${canPublish()?"You can publish":"Propose-only"}</span><span class="${/unavailable/.test(C().backend)?"warn":""}">Backend: ${esc(C().backend)}</span></div>
 </header>
 ${stale.length?`<div class="cms-stale" role="status"><span>⚠ <strong>${stale.length} stale item${stale.length>1?"s":""} need review:</strong> ${stale.map(i=>esc(i.title)).join(" · ")}</span><button class="btn small alt" onclick="cmsSelect('${stale[0].id}')">Open first stale item</button></div>`:""}
 <div class="cms-panel cms-toolbar">
  <div class="cms-roles" role="group" aria-label="Who is editing (pretend sign-in)">${ROLES.map(r=>`<button class="chip" aria-pressed="${S.cmsRole===r}" onclick="S.cmsRole='${r}';save();render()">${r}</button>`).join("")}</div>
  <div class="acts"><button class="btn small" onclick="cmsNew()">＋ New announcement</button>
  <button class="btn small alt" onclick="cmsUndo()" ${C().undo?"":"disabled"}>↩ Undo last publish</button>
  <a class="btn small alt" href="#/testpack">CMS test pack</a><a class="btn small alt" href="#/ops">Ops</a></div>
 </div>
 <p class="meta" style="margin:-6px 2px 14px">${canPublish()?"Publishing updates Groups, Services, announcement, poster and Visitors in this prototype.":"Publish is disabled for this role — propose instead, and Dave/Admin approves."} Real version: named Google Workspace/magic-link sign-in, leaver removal, no shared passwords. Backend stores counts/codes only, no personal data; live 123 Reg site untouched.</p>
 <div class="cms-grid">
  <aside class="cms-panel cms-side" aria-label="Content library">
   <div class="cms-panel-head"><h2>Library</h2><span class="meta">${C().items.length} items</span></div>
   <input type="search" aria-label="Search content" value="${esc(C().query||"")}" placeholder="Search group, leaflet, poster…" oninput="S.cms.query=this.value;save();render()">
   <nav class="cms-collections" aria-label="Collections">${[["all","All content"],...Object.entries(COLLECTIONS)].map(([k,v])=>`<button aria-pressed="${C().filter===k}" onclick="S.cms.filter='${k}';save();render()"><span>${v}</span><i>${count(k)}</i></button>`).join("")}</nav>
   <div class="cms-items">${list.map(i=>`<button class="cms-item ${i.id===x.id?"on":""}" onclick="cmsSelect('${i.id}')" ${i.id===x.id?'aria-current="true"':""}><span class="dot2 ${dot(i)}"></span><span><b>${esc(i.title)}</b><small>${esc(COLLECTIONS[i.collection])} · ${esc(statusOf(i))}${isStale(i)?' · <span class="stale-tag">⚠ stale</span>':""}</small></span></button>`).join("")||'<p class="meta">Nothing matches that search.</p>'}</div>
  </aside>
  <section class="cms-panel cms-editor" aria-label="Editor">
   <div class="cms-editor-head"><div><p class="eyebrow">${esc(COLLECTIONS[x.collection])}</p><h2>${esc(x.title)}</h2>
   <p class="meta">Updated ${new Date(x.updated).toLocaleString("en-GB")} · review by ${esc(x.reviewBy||"—")}</p></div>
   <span class="cms-pill ${isStale(x)?"amber":""}">${isStale(x)?"⚠ review overdue":esc(statusOf(x))}</span></div>
   <fieldset><legend>Content</legend>
   ${field("Title","title",x.title)}${field("Summary (plain English)","summary",x.summary,"textarea")}
   ${field("Details / boundary","body",x.body,"textarea")}</fieldset>
   <fieldset><legend>When &amp; where</legend>
   <div class="cms-2col">${field("When / hours","when",x.when)}${field("Public phone","phone",x.phone,"tel")}</div>
   ${field("Venue / where","venue",x.venue)}</fieldset>
   <fieldset><legend>Publishing</legend>
   <div class="cms-2col">${field("Publish from (schedule)","publishAt",x.publishAt,"date")}${field("Expires","expires",x.expires,"date")}
   ${field("Review by (stale warning)","reviewBy",x.reviewBy,"date")}</div></fieldset>
   <fieldset><legend>Image</legend>
   <div class="cms-2col"><label>Image<select id="cms-image">${["group","listening","visitor","children"].map(v=>`<option ${x.image===v?"selected":""}>${v}</option>`).join("")}</select></label>
   <label>Crop placeholder<select id="cms-crop">${["16:9","4:3","1:1"].map(v=>`<option ${x.crop===v?"selected":""}>${v}</option>`).join("")}</select></label></div>
   ${field("Image alt text (required before publish)","alt",x.alt)}
   <label>Focal point %<input id="cms-focal" type="range" min="0" max="100" value="${x.focal??50}"></label>
   <p class="meta">Crop is a placeholder control: the real version stores the focal point and generates sizes.</p></fieldset>
   <div class="cms-actions cms-editor-actions">
    <button class="btn alt" onclick="cmsSaveDraft()">Save draft</button>
    <button class="btn alt" onclick="cmsPropose()">Propose for Dave</button>
    <span class="spacer"></span>
    <button class="btn" onclick="cmsPublish()" ${canPublish()?"":"disabled title='Propose-only role'"}>Publish</button>
   </div>
   ${canPublish()?"":'<p class="meta">Publish is disabled for this role — propose instead.</p>'}
   <div class="cms-history"><h2>History</h2>
   ${x.history&&x.history.length?`<ul>${x.history.slice(0,5).map((h,i)=>`<li><span>${esc(h.title)} <span class="meta">· ${new Date(h.at).toLocaleString("en-GB")} · ${esc(h.by||"")}</span></span><button class="btn small alt" onclick="cmsRestore(${i})">Restore</button></li>`).join("")}</ul>`:'<p class="meta">No earlier versions yet. Publishing keeps the previous version here, with undo.</p>'}
   </div>
  </section>
  <aside class="cms-panel cms-preview" aria-label="Visitor view preview">
   <div class="cms-panel-head"><h2>Visitor view preview</h2>
   <span class="cms-seg"><button class="chip" aria-pressed="${C().preview==="phone"}" onclick="S.cms.preview='phone';save();render()">📱 Phone</button><button class="chip" aria-pressed="${C().preview==="desktop"}" onclick="S.cms.preview='desktop';save();render()">🖥 Desktop</button></span></div>
   ${previewCard(x)}
   <p class="meta" style="margin-top:12px">Exactly as a visitor sees it when published — no editor labels. Updates live as you type; status, review dates and image settings stay in the editor.</p>
  </aside>
 </div>
 <section class="cms-panel cms-luna" aria-label="Luna CMS assistant">
  <div class="cms-panel-head"><h2>✨ Luna CMS assistant</h2><span class="meta">Sensor, never publisher · dummy text only</span></div>
  <div class="cms-luna-grid">
   <div>
    <p class="meta" style="margin-top:0">Narrow jobs: scruffy email or voice → structured fields, plain-English rewrite, alt text, translation check, stale/duplicate/conflict flags, accessibility wording, change summary. No personal, safeguarding or case text.</p>
    <label>Scruffy trustee / office message<textarea id="cms-luna-in" placeholder="hi dave wealdstone thurs closed xmas week pls update xx"></textarea></label>
    <div class="cms-actions">
     <button class="btn alt" onclick="voiceInto('cms-luna-in')">🎙 Dictate</button>
     <button class="btn" onclick="cmsLunaExtract()">Luna: extract announcement/event</button>
     <button class="btn small alt" onclick="document.getElementById('cms-luna-in').value='office closed bank holiday monday, back wednesday 9am'">Sample: hours</button>
    </div>
    <div class="cms-assist">
     <button onclick="cmsLunaAssist('rewrite')">Plain-English rewrite<small>Selected item, warmer and clearer</small></button>
     <button onclick="cmsLunaAssist('alt')">Alt-text draft<small>For the selected image</small></button>
     <button onclick="cmsLunaAssist('accessibility')">Accessibility wording<small>Plain words, boundaries, phone</small></button>
     <button onclick="cmsLunaAssist('translation')">Translation-draft check<small>Human checker still required</small></button>
     <button onclick="cmsLunaAssist('conflicts')">Stale / duplicate / conflict<small>Flags, never silent fixes</small></button>
     <button onclick="cmsLunaAssist('summary')">Summarise changes<small>For Dave before approval</small></button>
    </div>
    <div id="cmsLunaOut" aria-live="polite"></div>
   </div>
   <div><div class="cms-panel-head"><h2>Proposition inbox</h2><span class="meta">${C().inbox.length} waiting</span></div>
   ${inboxHtml()}</div>
  </div>
 </section>
 <section class="cms-panel cms-audit" aria-label="Audit"><div class="cms-panel-head"><h2>Audit (dummy)</h2><span class="meta">Latest first</span></div>
 <ul>${(S.audit||[]).slice(0,8).map(a=>`<li><span>${esc(a.what)}</span><span class="meta">${new Date(a.at).toLocaleString("en-GB")} · ${esc(a.source||"")}</span></li>`).join("")||"<li>Nothing yet.</li>"}</ul></section>
 </div>`;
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
 const r=await fetch(P2_API.base+"/api/luna",{method:"POST",headers:{"Content-Type":"application/json",...(window.P2_AUTH?P2_AUTH.headers():{})},body:JSON.stringify({task,text})});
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

/* ---- Live in-site editing: hover/focus outline + label, click to edit ----
   No pencils everywhere. Edit mode is role-gated by the CMS role: Dave/Admin
   publish, Office/Supervisor/Trustee propose. Outline + floating chip only,
   so nothing shifts layout. Drawer edits the same CMS items/history/Luna. */
(function(){
"use strict";
let editMode=false,drawerKey=null,dirty=false,lastFocus=null;
const REG=new Map();
COLLECTIONS.pages="Page headings & text";
function ensurePageItems(){
 const defs=[
  ["cms-page-hero","Home hero heading","You don't have to grieve alone."],
  ["cms-page-lede","Home hero text","Tell us a little about what has happened. We will shape a personal plan: the next practical step, the right local help, and reading or listening in your language."],
  ["cms-page-heroimg","Home hero image","Illustration of a diverse group sitting calmly together with tea in a warm community room"]];
 defs.forEach(([id,title,summary])=>{if(!C().items.some(x=>x.id===id))
  C().items.push({id,collection:"pages",title,summary,body:"",when:"",venue:"",phone:"",status:"published",reviewBy:plusDays(90),publishAt:"",expires:"",image:"group",alt:summary,crop:"16:9",focal:50,updated:Date.now(),history:[]})});
 S.pageText=S.pageText||{};
}
ensurePageItems();
const style=document.createElement("style");style.textContent=`
.p2-editable{cursor:pointer}
.p2-edit-hover{outline:2px dashed #5b3a5e!important;outline-offset:3px}
.p2-edit-chip{position:fixed;z-index:90;background:#5b3a5e;color:#fff;font:700 .78rem system-ui,sans-serif;
 padding:4px 10px;border-radius:999px;pointer-events:none;box-shadow:0 4px 14px rgba(36,53,43,.3);display:none;white-space:nowrap}
.p2-edit-toggle{position:fixed;right:14px;bottom:88px;z-index:85;background:#5b3a5e;color:#fff;border:0;border-radius:999px;
 padding:12px 18px;font:800 .92rem system-ui,sans-serif;box-shadow:0 8px 24px rgba(36,53,43,.3);min-height:48px}
@media(min-width:900px){.p2-edit-toggle{bottom:20px}}
.p2-edit-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:88px;z-index:86;display:none;gap:9px;align-items:center;
 background:#24352b;color:#fff;border-radius:16px;padding:9px 12px;box-shadow:0 10px 30px rgba(36,53,43,.35);
 font:700 .84rem system-ui,sans-serif;max-width:96vw;flex-wrap:wrap;justify-content:center;width:max-content}
@media(min-width:900px){.p2-edit-bar{bottom:20px}}
.p2-edit-bar.on{display:flex}.p2-edit-bar select{width:auto;max-width:158px;padding:7px 9px;border-radius:9px;font-size:.84rem}
.p2-edit-bar button{border:0;border-radius:10px;padding:9px 14px;font-weight:800;background:#fff;color:#14532d;min-height:42px}
.p2-edit-bar button.ghost{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.5)}
.p2-drawer{position:fixed;z-index:95;background:#fffdf8;box-shadow:0 18px 50px rgba(36,53,43,.35);
 right:0;top:0;height:100dvh;width:min(420px,100vw);overflow:auto;padding:22px 22px 96px;display:none}
.p2-drawer.on{display:block}
@keyframes p2-drawer-in{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
.p2-drawer.on{animation:p2-drawer-in 240ms cubic-bezier(.22,.61,.36,1) both}
@media(max-width:640px){@keyframes p2-drawer-in{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}}
.p2-edit-chip{transition:opacity 120ms ease}
body.motion-off .p2-drawer.on{animation:none!important}
@media(prefers-reduced-motion:reduce){.p2-drawer.on{animation:none!important}}
@media(max-width:640px){.p2-drawer{top:auto;bottom:0;left:0;right:0;width:100vw;height:auto;max-height:82dvh;border-radius:22px 22px 0 0}}
.p2-drawer h2{font-family:Georgia,serif;color:#14532d;font-size:1.35rem;margin:.15em 0 .3em}
.p2-drawer label{font-size:.88rem;font-weight:700;display:block;margin:13px 0 0;color:#3c4f43}
.p2-drawer input,.p2-drawer select,.p2-drawer textarea{margin-top:5px;padding:10px 13px;border:1.5px solid #d8d0ba;border-radius:11px;font-size:.95rem;width:100%}
.p2-drawer textarea{min-height:80px}
.p2-drawer .acts{display:flex;flex-wrap:wrap;gap:9px;margin-top:18px;position:sticky;bottom:0;background:#fffdf8;padding:12px 0 4px}
.p2-drawer .acts .btn{border-radius:11px;padding:11px 16px;min-height:44px}
.p2-drawer-close{float:right;border:1.5px solid #cfc7ad;background:#fff;border-radius:999px;width:42px;height:42px;font-size:1.05rem}
body.p2-editing main a,body.p2-editing main button{cursor:pointer}
`;
document.head.appendChild(style);
const chip=document.createElement("div");chip.className="p2-edit-chip";chip.setAttribute("aria-hidden","true");document.body.appendChild(chip);
const toggle=document.createElement("button");toggle.className="p2-edit-toggle";toggle.textContent="✎ Edit site";
toggle.setAttribute("aria-pressed","false");toggle.setAttribute("aria-label","Turn on live in-site editing (prototype, role-gated)");
document.body.appendChild(toggle);
const bar=document.createElement("div");bar.className="p2-edit-bar";bar.setAttribute("role","toolbar");bar.setAttribute("aria-label","Edit mode");
document.body.appendChild(bar);
const drawer=document.createElement("aside");drawer.className="p2-drawer";drawer.setAttribute("role","dialog");
drawer.setAttribute("aria-modal","false");drawer.setAttribute("aria-label","Inline editor");document.body.appendChild(drawer);

function renderBar(){
 bar.innerHTML=`<span>✎ Visitor preview · Edit mode — hover or tap anything</span>
 <label style="margin:0;color:#fff">Role <select id="p2EditRole" aria-label="Editing role">${ROLES.map(r=>`<option ${S.cmsRole===r?"selected":""}>${r}</option>`).join("")}</select></label>
 <span>${canPublish()?"Can publish":"Propose-only"}</span>
 <button class="ghost" id="p2EditUndo" ${C().undo?"":"disabled"}>↩ Undo</button>
 <a href="#/cms" style="color:#ffd98a;font-weight:800">Content studio</a>
 <button id="p2EditDone">Done</button>`;
 const sel=bar.querySelector("#p2EditRole");sel.onchange=()=>{S.cmsRole=sel.value;save();renderBar();if(drawerKey)openDrawer(drawerKey,true)};
 bar.querySelector("#p2EditDone").onclick=()=>setEditMode(false);
 const u=bar.querySelector("#p2EditUndo");if(u)u.onclick=async()=>{await window.cmsUndo();renderBar()};
}
function setEditMode(on){
 editMode=on;document.body.classList.toggle("p2-editing",on);
 if(on&&window.scrubProto){scrubProto(document.querySelector("#main"),true);scrubProto(document.querySelector("footer"),true)}
 toggle.setAttribute("aria-pressed",String(on));toggle.style.display=on?"none":"";
 bar.classList.toggle("on",on);if(on)renderBar();else{closeDrawer(false);hideChip()}
 annotate();if(!on)render();toast(on?"Visitor preview with editor chrome — hover, focus or tap an element to edit it":"Edit mode off");
}
toggle.onclick=()=>setEditMode(true);

function reg(el,key,itemId,field,label,kind){
 if(!el)return;el.dataset.editKey=key;REG.set(key,{itemId,field,label,kind,el});
 if(editMode){el.classList.add("p2-editable");el.tabIndex=0;el.setAttribute("aria-label","Edit "+label)}
 else{el.classList.remove("p2-editable","p2-edit-hover");el.removeAttribute("tabindex");el.removeAttribute("aria-label")}
}
let annotating=false;
function annotate(){
 if(annotating)return;annotating=true;
 try{
  REG.clear();const main=document.querySelector("#main");if(!main)return;
  const r=typeof route==="function"?route():"";
  if(["cms","testpack"].includes(r)){hideChip();return}
  /* Page text overrides (English; translations stay draft-checked) */
  if(S.lang==="en"&&r==="home"){
   const h1=main.querySelector(".hero h1"),lede=main.querySelector(".hero .lede");
   if(h1&&S.pageText["cms-page-hero"])h1.textContent=S.pageText["cms-page-hero"];
   if(lede&&S.pageText["cms-page-lede"])lede.textContent=S.pageText["cms-page-lede"];
  }
  /* Announcement */
  const ann=main.querySelector('section[role="status"] h2');
  if(ann){const it=C().items.filter(x=>x.collection==="announcements").sort((a,b)=>b.updated-a.updated)[0];
   if(it)reg(ann,"announcement",it.id,"summary","announcement","announcement")}
  /* Hero heading / text / image */
  if(r==="home"){
   reg(main.querySelector(".hero h1"),"hero-h1","cms-page-hero","summary","heading · Home hero","heading");
   reg(main.querySelector(".hero .lede"),"hero-lede","cms-page-lede","summary","text · Home hero","text");
   reg(main.querySelector(".hero-media img"),"hero-img","cms-page-heroimg","alt","image · Home hero","image");
  }
  /* Group and service cards, with nested heading/text/image targets */
  main.querySelectorAll("article.card").forEach((card,ci)=>{
   const h3=card.querySelector("h3");if(!h3)return;const name=h3.textContent.trim();
   const g=GROUPS.find(x=>x.name===name),sv=SERVICES.find(x=>x.name===name);
   const it=g?C().items.find(x=>x.collection==="groups"&&x.ref===g.id)
           :sv?C().items.find(x=>x.collection==="services"&&x.ref===sv.id):null;
   if(!it)return;const kind=g?"group":"service";
   reg(card,"card-"+it.id,it.id,"summary",kind+" · "+name,kind);
   reg(h3,"title-"+it.id,it.id,"title","heading · "+name,"heading");
   const img=card.querySelector("img[data-p2img]");
   if(img)reg(img,"img-"+it.id,it.id,"alt","image · "+name,"image");
   const paras=[...card.querySelectorAll("p")].filter(p=>p.textContent.trim().length>25&&!p.classList.contains("meta"));
   if(paras[0])reg(paras[0],"text-"+it.id,it.id,"summary","text · "+name,"text");
  });
  /* Generic headings and ledes elsewhere */
  if(r!=="home"){
   main.querySelectorAll("h1").forEach((h,i)=>{
    const id="cms-page-"+r+"-h1";ensureGeneric(id,h.textContent.trim());
    if(S.lang==="en"&&S.pageText[id])h.textContent=S.pageText[id];
    reg(h,"h1-"+r,id,"summary","heading · "+h.textContent.trim().slice(0,40),"heading")});
   main.querySelectorAll("p.lede").forEach((p,i)=>{
    const id="cms-page-"+r+"-lede";ensureGeneric(id,p.textContent.trim());
    if(S.lang==="en"&&S.pageText[id])p.textContent=S.pageText[id];
    reg(p,"lede-"+r,id,"summary","text · introduction","text")});
  }
 }finally{annotating=false}
}
function ensureGeneric(id,text){
 if(!C().items.some(x=>x.id===id))C().items.push({id,collection:"pages",title:id.replace("cms-page-","").replace(/-/g," "),
  summary:text,body:"",when:"",venue:"",phone:"",status:"published",reviewBy:plusDays(90),publishAt:"",expires:"",
  image:"group",alt:"",crop:"16:9",focal:50,updated:Date.now(),history:[]});
}
function showChip(el,label){
 const r=el.getBoundingClientRect();chip.textContent="✎ "+label;chip.style.display="block";
 chip.style.left=Math.max(8,Math.min(r.left,innerWidth-chip.offsetWidth-8))+"px";
 chip.style.top=Math.max(8,r.top-chip.offsetHeight-6)+"px";
 el.classList.add("p2-edit-hover");
}
function hideChip(){chip.style.display="none";document.querySelectorAll(".p2-edit-hover").forEach(e=>e.classList.remove("p2-edit-hover"))}
function targetFrom(e){const el=e.target.closest?e.target.closest("[data-edit-key]"):null;
 return el&&REG.has(el.dataset.editKey)?el:null}
document.addEventListener("mouseover",e=>{if(!editMode)return;const el=targetFrom(e);
 if(el)showChip(el,REG.get(el.dataset.editKey).label);else hideChip()});
document.addEventListener("focusin",e=>{if(!editMode)return;const el=targetFrom(e);
 if(el)showChip(el,REG.get(el.dataset.editKey).label)});
document.addEventListener("focusout",()=>{if(editMode)hideChip()});
document.addEventListener("click",e=>{
 if(!editMode)return;const el=targetFrom(e);if(!el)return;
 e.preventDefault();e.stopPropagation();lastFocus=el;openDrawer(el.dataset.editKey);
},true);
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"){if(drawer.classList.contains("on"))closeDrawer(true);else if(editMode)setEditMode(false);return}
 if(!editMode)return;const el=targetFrom(e);
 if(el&&(e.key==="Enter"||e.key===" ")){e.preventDefault();lastFocus=el;openDrawer(el.dataset.editKey)}
});
const mainEl=document.querySelector("#main");
if(mainEl)new MutationObserver(()=>{if(!annotating)setTimeout(annotate,30)}).observe(mainEl,{childList:true});

function drawerField(label,id,val,area){
 return `<label>${label}${area?`<textarea id="p2d-${id}">${esc(val||"")}</textarea>`:`<input id="p2d-${id}" value="${esc(val||"")}">`}</label>`;
}
function openDrawer(key,keep){
 const t=REG.get(key);if(!t)return;const x=C().items.find(i=>i.id===t.itemId);if(!x)return;
 drawerKey=key;dirty=false;C().selected=x.id;
 const structured=["groups","services","announcements","events","handbook","leaflets","poster"].includes(x.collection);
 drawer.innerHTML=`
 <button class="p2-drawer-close" id="p2dClose" aria-label="Close editor">✕</button>
 <p class="eyebrow">${esc(t.label)} · ${esc(COLLECTIONS[x.collection]||x.collection)}</p>
 <h2>Edit in place</h2>
 <p class="meta">${canPublish()?"Draft, publish and undo here — same history as the Content studio.":"Propose-only role: Dave/Admin approves before anything appears."} Preview updates live behind this panel.</p>
 ${drawerField("Title","title",x.title)}
 ${drawerField(x.collection==="pages"?"Text":"Summary (plain English)","summary",x.summary,true)}
 ${structured?drawerField("Details / boundary","body",x.body,true):""}
 ${structured?drawerField("When / hours","when",x.when)+drawerField("Venue / where","venue",x.venue)+drawerField("Public phone","phone",x.phone):""}
 <label>Image<select id="p2d-image">${["group","listening","visitor","children"].map(v=>`<option ${x.image===v?"selected":""}>${v}</option>`).join("")}</select></label>
 ${drawerField("Image alt text (required)","alt",x.alt)}
 <p class="meta" id="p2dLunaOut" aria-live="polite"></p>
 <div class="acts">
  <button class="btn alt" id="p2dLuna">✨ Luna rewrite</button>
  <button class="btn alt" id="p2dDraft">Save draft</button>
  <button class="btn alt" id="p2dPropose">Propose</button>
  <button class="btn" id="p2dPublish" ${canPublish()?"":"disabled title='Propose-only role'"}>Publish</button>
 </div>
 <p class="meta">Esc closes without publishing. History and undo live in the <a href="#/cms">Content studio</a>.</p>`;
 drawer.classList.add("on");
 drawer.querySelector("#p2dClose").onclick=()=>closeDrawer(true);
 const focusId=t.field==="alt"?"alt":t.field==="title"?"title":"summary";
 const f=drawer.querySelector("#p2d-"+focusId);if(f&&!keep){f.focus();f.select&&f.select()}
 drawer.querySelectorAll("input,textarea,select").forEach(el=>el.addEventListener("input",()=>{dirty=true;livePreview(t,x)}));
 drawer.querySelector("#p2dDraft").onclick=()=>saveInline(t,x,"draft");
 drawer.querySelector("#p2dPropose").onclick=()=>saveInline(t,x,"propose");
 const pub=drawer.querySelector("#p2dPublish");if(pub)pub.onclick=()=>saveInline(t,x,"publish");
 drawer.querySelector("#p2dLuna").onclick=()=>lunaRewrite(t,x);
 showChip(t.el,t.label);
}
function readDrawer(x){
 const g=id=>{const el=drawer.querySelector("#p2d-"+id);return el?el.value.trim():(x[id]||"")};
 return {...x,title:g("title")||x.title,summary:g("summary"),body:g("body"),when:g("when"),
  venue:g("venue"),phone:g("phone"),image:g("image")||x.image,alt:g("alt"),updated:Date.now()};
}
function livePreview(t,x){
 const v=readDrawer(x);const el=t.el;if(!el||!document.contains(el))return;
 if(t.kind==="heading")el.textContent=t.field==="title"?v.title:v.summary;
 else if(t.kind==="text"||t.kind==="announcement")el.textContent=v.summary;
 else if(t.kind==="image"){el.alt=v.alt;if(window.P2_IMG&&P2_IMG[v.image])el.src=P2_IMG[v.image]}
 else{const h=el.querySelector("h3");if(h)h.textContent=v.title;
  const img=el.querySelector("img[data-p2img]");if(img){img.alt=v.alt;if(window.P2_IMG&&P2_IMG[v.image])img.src=P2_IMG[v.image]}}
}
async function saveInline(t,x,mode){
 const before=JSON.parse(JSON.stringify(x));const next=readDrawer(x);
 if(mode==="publish"&&!next.alt){toast("Alt text required before publishing");return}
 if(mode==="draft"){next.status="draft";replaceItem(next);audit("Saved inline draft: "+next.title);
  await backend("draft",next.collection);save();dirty=false;closeDrawer(false);render();toast("Draft saved — not live yet");return}
 if(mode==="propose"){next.status="draft";replaceItem(next);
  C().inbox.unshift({original:"Inline proposal by "+S.cmsRole,title:next.title,summary:next.summary,
   detail:next.when+" · "+next.venue,flags:["Human approval required"],source:"In-site editing",itemId:next.id});
  audit("Proposed inline edit: "+next.title);await backend("propose",next.collection);save();dirty=false;
  closeDrawer(false);render();toast("Proposed — Dave/Admin approves in the Content studio inbox");return}
 next.history=[{...before,at:Date.now(),by:S.cmsRole},...(next.history||[])].slice(0,10);
 next.status="published";
 C().undo={id:next.id,before,pageTextBefore:JSON.parse(JSON.stringify(S.pageText||{}))};
 replaceItem(next);
 if(next.collection==="pages")S.pageText[next.id]=next.summary;
 if(next.collection==="announcements")S.announcement=next.summary;
 applyPublished();audit("Published inline edit: "+next.title);
 await backend("publish",next.collection);save();dirty=false;closeDrawer(false);render();renderBar();
 toast("Published in place — everywhere it appears",async()=>{await window.cmsUndo();renderBar()});
}
async function lunaRewrite(t,x){
 const out=drawer.querySelector("#p2dLunaOut");const cur=readDrawer(x);
 out.textContent="Asking Luna for a plainer rewrite… dummy text only.";
 let proposal="",source="live Luna";
 try{const d=await luna("ask_draft","Plain-English rewrite for dummy CMS item: "+cur.title+". "+cur.summary);
  proposal=d.result.draft||cur.summary}
 catch(e){source="manual fallback (Luna unavailable — fail closed)";proposal=cur.summary.replace(/\s+/g," ").trim()}
 const ta=drawer.querySelector("#p2d-summary");ta.value=proposal;dirty=true;livePreview(t,x);
 out.textContent="Luna rewrite ("+source+") filled in — read it, edit it, then draft/propose/publish. Human check required.";
 audit("Luna inline rewrite proposed: "+cur.title,source);
}
function closeDrawer(revert){
 const was=drawer.classList.contains("on");drawer.classList.remove("on");drawerKey=null;hideChip();
 if(was&&revert&&dirty){dirty=false;render()}
 if(lastFocus&&document.contains(lastFocus))lastFocus.focus({preventScroll:true});
}
/* Undo also restores page-text overrides */
const origUndo=window.cmsUndo;
window.cmsUndo=async()=>{const pt=C().undo&&C().undo.pageTextBefore;await origUndo();
 if(pt){S.pageText=pt;save();render()}};
window.p2SetEditMode=setEditMode;
window.p2Annotate=annotate;
const EDIT_TASKS=[
 {id:"edit-hover-heading",who:"Dave",title:"In-site editing: hover a heading",start:"#/home",steps:["Tap Edit site","Hover or focus the hero heading — outline and label chip appear, nothing shifts","Click, change the words, watch live preview, publish, undo"]},
 {id:"edit-group-card",who:"Office / Dave",title:"In-site editing: edit a group card in place",start:"#/groups",steps:["Turn on Edit site","Tap a group card, then its heading and image — each labels itself","Change the time, save draft, publish, check Groups and CMS history"]},
 {id:"edit-trustee-propose",who:"Trustee / Dave",title:"In-site editing: trustee proposes, Dave approves",start:"#/home",steps:["Edit mode, role Trustee (propose-only)","Edit the announcement and propose — publish is disabled","Dave approves in the Content studio inbox"]},
 {id:"edit-keyboard-touch",who:"Bobbi / Ferah",title:"In-site editing: keyboard and touch",start:"#/services",steps:["Edit mode on phone: tap a service card to open the drawer","Desktop: Tab to an element, Enter to edit, Esc to close","Done exits edit mode; page behaves normally again"]}];
EDIT_TASKS.forEach(t=>{if(!TEST_TASKS.some(y=>y.id===t.id))TEST_TASKS.push(t)});
if(!COVERAGE.some(c=>c[0].includes("In-site editing")))COVERAGE.push(
 ["Live in-site editing","#/home","Edit mode toggle, hover/focus outline + label chip, inline drawer, live preview, draft/publish/undo, Luna rewrite, keyboard and touch"]);
setTimeout(annotate,60);
})();
try{render()}catch(e){}
})();

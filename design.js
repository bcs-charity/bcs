// BCS twin design switcher: Original (faithful to live production) is the default.
// Variants are CSS themes over the same pages/content. Choice persists in
// localStorage and can be shared via ?design=original|possible.
// Retired variants (improved, calm) map to Possible so old links never break.
(function () {
  var DESIGNS = ['original', 'possible'];
  var LABELS = { original: 'Original', possible: 'Possible 1 (rejected archive)' };
  function valid(d) { return DESIGNS.indexOf(d) !== -1; }
  function norm(d){ return (d==='calm'||d==='improved') ? 'possible' : d; }
  var CLEAN_TWIN_HOST = location.hostname === 'new.bereavementcareandsupport.co.uk';
  function initial() {
    /* Clean twin (26 Dec 2026): Original parity only. Possible lives in
       its separate gated prototype repo; ?design=possible and any stale
       stored choice are ignored on every host, so no prototype design
       or hidden Possible panel can surface from the twin. */
    return 'original';
  }
  var current = initial();
  document.documentElement.setAttribute('data-design', current);
  // ?design= is authoritative: sync storage so no stale variant can win later.
  try { localStorage.setItem('bcs-design', current); } catch (e) {}

  function apply(d, push) {
    if (!valid(d)) return;
    current = d;
    document.documentElement.setAttribute('data-design', d);
    try { localStorage.setItem('bcs-design', d); } catch (e) {}
    if (push) {
      var url = new URL(location.href);
      url.searchParams.set('design', d);
      history.replaceState(null, '', url);
    }
    var btns = document.querySelectorAll('.design-switcher button');
    btns.forEach(function (b) {
      var on = b.getAttribute('data-design-choice') === d;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('active', on);
    });
  }

  function build() {
    var bar = document.createElement('div');
    bar.className = 'design-switcher';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Choose a design');
    var label = document.createElement('span');
    label.textContent = 'Archive designs:';
    bar.appendChild(label);
    DESIGNS.forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = LABELS[d];
      b.setAttribute('data-design-choice', d);
      b.addEventListener('click', function () { apply(d, true); });
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
    apply(current, false);
  }
  /* Design switcher retired on the twin: Original only (see initial). */
})();
// Announcement: seasonal message is static (no rotation of essential information).
(function(){addEventListener('scroll',function(){var h=document.querySelector('header');if(h)h.classList.toggle('shrunk',scrollY>40);},{passive:true});})();
// Auto-fit hero H1 to viewport (mirrors production GoDaddy WideInset JS).
// Fixed vw sizing clipped on real Chrome where Abril Fatface actually
// loads (wider than headless fallback) / Windows display scaling shrinks
// the CSS viewport. Measure rendered text and scale font to fit with
// 95% of viewport width (pure proportion, no px cap), whatever font/viewport is real.
(function () {
  function fit() {
    return; // v29: live hero is two-column with fixed 48px heading; no auto-fit.
    var h = document.querySelector('.prod-hero h1');
    if (!h) return;
    if (document.documentElement.getAttribute('data-design') !== 'original' || innerWidth <= 700) {
      h.style.fontSize = ''; return;
    }
    h.style.fontSize = ''; // reset to CSS base before measuring
    var target = innerWidth * 0.95;
    for (var i = 0; i < 4; i++) {
      var range = document.createRange();
      range.selectNodeContents(h);
      var w = range.getBoundingClientRect().width;
      if (!w || Math.abs(w - target) < 2) break;
      var fs = parseFloat(getComputedStyle(h).fontSize);
      h.style.fontSize = (fs * target / w) + 'px';
    }
  }
  function run() { fit(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  addEventListener('load', run);
  addEventListener('resize', run);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  // Re-fit when design variant is switched
  new MutationObserver(run).observe(document.documentElement, { attributes: true, attributeFilter: ['data-design'] });
})();

// Keep design switcher above cookie banner so DECLINE/ACCEPT stay visible
(function(){function sync(){var c=document.getElementById('cookie');if(c){document.body.classList.add('cookie-visible');document.documentElement.style.setProperty('--cookie-h',c.offsetHeight+'px');}else{document.body.classList.remove('cookie-visible');}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync);else sync();
addEventListener('resize',sync);new MutationObserver(sync).observe(document.body||document.documentElement,{childList:true,subtree:true});})();

// Possible: audience-journey nav. Original untouched (production nav).
(function(){function nav(){var n=document.querySelector('header nav');if(!n)return;if(!n.dataset.orig)n.dataset.orig=n.innerHTML;var d=document.documentElement.getAttribute('data-design');
if(d==='possible'){var tab=new URLSearchParams(location.search).get('tab'),page=location.pathname.split('/').pop()||'index.html';function cur(k){return (page==='index.html'&&((tab||'me')===k))||page===k?' aria-current="page"':'';}n.innerHTML='<div class="navitem"><a href="index.html?design=possible&tab=me#px-journey"'+cur('me')+'>I need help</a></div><div class="navitem"><a href="index.html?design=possible&tab=child#px-journey"'+cur('child')+'>Children</a></div><div class="navitem"><a href="index.html?design=possible&tab=refer#px-journey"'+cur('refer')+'>Refer someone</a></div><div class="navitem"><a href="join-our-team.html"'+cur('join-our-team.html')+'>Volunteer</a></div><div class="navitem"><a href="background.html"'+cur('background.html')+'>About us</a></div><div class="navitem"><a class="px-nav-search" href="search.html"'+cur('search.html')+'>Search</a></div><div class="navitem"><a class="px-nav-donate" href="you-can-donate-here-1.html"'+cur('you-can-donate-here-1.html')+'>Donate</a></div>';}
else{n.innerHTML=n.dataset.orig;}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',nav);else nav();
new MutationObserver(nav).observe(document.documentElement,{attributes:true,attributeFilter:['data-design']});})();
// Possible group finder filter
(function(){function f(){var i=document.getElementById('groupFilter');if(!i)return;i.addEventListener('input',function(){var q=i.value.toLowerCase();document.querySelectorAll('#groupList article').forEach(function(a){a.style.display=a.dataset.area.indexOf(q)>-1||a.textContent.toLowerCase().indexOf(q)>-1?'':'none';});});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f();})();

// Possible v15: journey tabs, group filter chips, live office status,
// animated stats, scroll reveal, search overlay, podcast player UI, quote rotation
(function(){
function ready(f){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f();}
ready(function(){
 // journey tabs
 var tabs=document.querySelectorAll('[data-journey]');
 tabs.forEach(function(t){t.addEventListener('click',function(){
   tabs.forEach(function(x){x.setAttribute('aria-selected',x===t?'true':'false');});
   document.querySelectorAll('[data-panel]').forEach(function(p){p.hidden=p.dataset.panel!==t.dataset.journey;});
 });});
 // group filter chips + search
 function filterGroups(q){document.querySelectorAll('#groupList article').forEach(function(a){a.style.display=(q==='all'||a.dataset.area.indexOf(q)>-1||a.textContent.toLowerCase().indexOf(q)>-1)?'':'none';});}
 document.querySelectorAll('[data-filter]').forEach(function(b){b.addEventListener('click',function(){
   document.querySelectorAll('[data-filter]').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});
   filterGroups(b.dataset.filter);});});
 var gi=document.getElementById('groupFilter');
 if(gi)gi.addEventListener('input',function(){filterGroups(gi.value.toLowerCase()||'all');});
 // live office status: Mon/Wed/Thu 9-15
 var st=document.getElementById('pxStatus'),dot=document.getElementById('pxDot');
 if(st){var n=new Date(),d=n.getDay(),h=n.getHours()+n.getMinutes()/60,open=[1,3,4].indexOf(d)>-1&&h>=9&&h<15;
  st.textContent=open?'Our office is open now (until 3pm) — call 020 8427 5720.':'Our office is currently closed. Open Monday, Wednesday and Thursday, 9am to 3pm — leave a message and we will call you back.';
  if(dot&&open)dot.classList.add('open');}
 // animated counters + reveal
 var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){
   if(!e.isIntersecting)return;e.target.classList.add('in');
   e.target.querySelectorAll('[data-count]').forEach(function(el){var end=+el.dataset.count,t0=null;
     function step(ts){if(!t0)t0=ts;var p=Math.min((ts-t0)/1200,1);el.textContent=Math.round(end*p);if(p<1)requestAnimationFrame(step);}
     requestAnimationFrame(step);});
   io.unobserve(e.target);});},{threshold:.15}):null;
 document.querySelectorAll('.reveal').forEach(function(el){if(io)io.observe(el);else el.classList.add('in');});
 // search overlay
 var ov=document.getElementById('pxSearch');
 function openSearch(){if(!ov)return;ov.hidden=false;var i=ov.querySelector('input');if(i)i.focus();}
 function closeSearch(){if(ov)ov.hidden=true;}
 document.querySelectorAll('[data-open-search]').forEach(function(b){b.addEventListener('click',openSearch);});
 document.querySelectorAll('[data-close-search]').forEach(function(b){b.addEventListener('click',closeSearch);});
 document.addEventListener('keydown',function(e){if(e.key==='Escape')closeSearch();
   if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();}});
 // Listening links go to the real recordings; no simulated player.
});
})();
// Possible v16: deep-link tabs, prefill, live status next opening + urgent,
// Christmas date-aware, group counts, live search results
(function(){function ready(f){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f();}
ready(function(){
 function selectTab(name,push){var tabs=document.querySelectorAll('[data-journey]');var found=false;
  tabs.forEach(function(t){var on=t.dataset.journey===name;if(on)found=true;t.setAttribute('aria-selected',on?'true':'false');});
  if(!found)return;document.querySelectorAll('[data-panel]').forEach(function(p){p.hidden=p.dataset.panel!==name;});
  if(push){var u=new URL(location.href);u.searchParams.set('tab',name);history.replaceState(null,'',u);}}
 document.querySelectorAll('[data-journey]').forEach(function(t){t.addEventListener('click',function(){selectTab(t.dataset.journey,true);});});
 document.querySelectorAll('[data-goto-tab]').forEach(function(a){a.addEventListener('click',function(){selectTab(a.dataset.gotoTab,true);});});
 var tab=new URLSearchParams(location.search).get('tab');if(tab)selectTab(tab,false);
 document.querySelectorAll('[data-prefill]').forEach(function(a){a.addEventListener('click',function(){var s=document.getElementById('pxWho');if(s)s.value=a.dataset.prefill;});});
 // live status with next opening
 var st=document.getElementById('pxStatus'),dot=document.getElementById('pxDot'),urg=document.getElementById('pxUrgent');
 if(st){var n=new Date(),days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],openDays=[1,3,4];
  var h=n.getHours()+n.getMinutes()/60,open=openDays.indexOf(n.getDay())>-1&&h>=9&&h<15;
  if(open){st.textContent='Our office is open now until 3pm today — call 020 8427 5720.';if(dot)dot.classList.add('open');}
  else{var next=null;for(var i=0;i<8;i++){var d=new Date(n);d.setDate(n.getDate()+i);if(openDays.indexOf(d.getDay())>-1&&(i>0||h<9)){next=d;break;}}
   var label=next?(next.toDateString()===n.toDateString()?'today at 9am':days[next.getDay()]+' at 9am'):'Monday at 9am';
   st.textContent='Our office is closed now. We next open '+label+' (Mon/Wed/Thu 9am–3pm) — leave a message and we will call you back.';
   if(urg)urg.hidden=false;}}
 // Christmas period: point at seasonal opening times instead of normal hours
 var nowD=new Date(),md=(nowD.getMonth()+1)*100+nowD.getDate();
 if(st&&(md>=1221||md<=104)){st.innerHTML='Christmas period: our opening times change — see <a href="#px-journey" data-goto-tab="christmas">Christmas opening times &amp; helplines</a>. Leave a message on 020 8427 5720 and we will call you back.';}
 // Christmas date-aware: open details in Dec/early Jan
 var cd=document.getElementById('pxChristmasDetails');if(cd){var m=new Date().getMonth();if(m===11||m===0)cd.open=true;}
 // group counts
 var arts=[].slice.call(document.querySelectorAll('#groupList article'));
 function counts(){['all','harrow','hillingdon','children'].forEach(function(k){var el=document.querySelector('[data-count-for="'+k+'"]');
   if(el)el.textContent='('+(k==='all'?arts.length:arts.filter(function(a){return a.dataset.area.indexOf(k)>-1;}).length)+')';});
  var gc=document.getElementById('groupCount');if(gc){var shown=arts.filter(function(a){return a.style.display!=='none';}).length;gc.textContent=shown?shown+' group(s) shown':'No groups match that search — try “Harrow”, “Hillingdon” or call 020 8427 5720.';}}
 counts();document.querySelectorAll('[data-filter]').forEach(function(b){b.addEventListener('click',function(){setTimeout(counts,0);});});
 var gi=document.getElementById('groupFilter');if(gi)gi.addEventListener('input',function(){setTimeout(counts,0);});
 // live search
 var pages=[['I need help — start here','index.html?design=possible&tab=me#px-journey','help lost someone grief talk'],['Children & young people','children-and-young-people.html','children child young school parent'],['Children’s visitors','childrens-visitors-1.html','children visitors home school'],['Drop-in groups','drop-in-support-groups.html','groups drop harrow hillingdon meet'],['Christmas support','index.html?design=possible&tab=christmas#px-journey','christmas seasonal helplines opening times'],['Christmas blog','blog.html','christmas grief blog'],['What to expect','what-to-expect-1.html','help expect listen first call'],['One-to-one support','bereavement-support-1.html','talk one to one visitor support'],['How we can help you','how-we-can-help-you.html','help support services remembered podcasts'],['FAQs','faqs.html','questions help free confidential'],['Visits & referrals','visits-and-referrals.html','refer referral professional gp school consent'],['Understanding grief','understanding-grief.html','grief stages feelings'],['About bereavement','about-bereavement.html','about grief'],['Feeling so up and down','feeling-so-up-and-down.html','feelings mood up down'],['Grief is universal','grief-is-universal.html','grief universal culture faith'],['The stages of grief','the-stages-of-grief-1.html','stages grief'],['Resources','resources.html','remembered podcast listen links guides'],['Video library','video-library-1.html','video watch listen'],['News & future events','news.html','news events future training course'],['Newsletters','newsletters.html','newsletter archive'],['Blog','blog.html','blog articles'],['Training','training.html','training course volunteer register'],['Volunteer / join our team','join-our-team.html','volunteer join team roles'],['Bereavement supporters','bereavement-supporters.html','volunteer supporter visitor'],['Donate','you-can-donate-here-1.html','donate giving gift support free'],['Our donors','our-donors.html','donors supporters corporate'],['About us','about-us-1.html','about charity history'],['Background','background.html','background history founded 1981'],['Trustees','trustees.html','trustees board'],['Our employees','our-employees-1.html','employees staff team'],['Membership','membership.html','membership join forms'],['Testimonials','testimonials-1.html','testimonials stories feedback'],['Annual report','annual-report.html','annual report accounts'],['Safeguarding policies','safeguarding-policies.html','safeguarding policy children safety'],['Policies, GDPR & API','policies-gdpr-and-api.html','policies gdpr privacy data'],['Downloads & GDPR','downloads-gdpr.html','downloads constitution leaflet forms'],['Privacy policy','privacy-policy.html','privacy cookies data'],['Advanced personal info','advanced-personal-info.html','wishes end of life checklist'],['Bereavement Care book','bereavement-care-book-1.html','book'],['Bereavement feedback','bereavement-feedback-1.html','feedback form'],['Contact us','contact-us-1.html','contact phone email address lodge'],['Previous events','previous-events-1.html','previous events highclere carol singing bridge lunch'],['Previous conferences','previous-conferences-1.html','previous conferences annual conference speakers'],['Conference 2020-2024','conference-2020-2024.html','conference 2020 2021 2022 2023 2024 annual'],['Dangoor Award Ceremony','dangoor-award-ceremony.html','dangoor award faith belief forum'],['GDPR downloads','gdpr.html','gdpr consent privacy notice download'],['Membership forms','membership-1.html','membership forms individual corporate download'],['Information in other languages','languages.html','languages romanian gujarati punjabi tamil urdu polish arabic'],['Search','search.html','search find']];
 var si=document.getElementById('pxSearchInput'),sr=document.getElementById('pxSearchResults');
 if(si&&sr)si.addEventListener('input',function(){var q=si.value.trim().toLowerCase();sr.innerHTML='';
  if(q.length<2)return;pages.filter(function(p){var hay=(p[0]+' '+p[2]).toLowerCase();return q.split(/\s+/).every(function(w){return hay.indexOf(w)>-1;});}).slice(0,8).forEach(function(p){
   var li=document.createElement('li');var a=document.createElement('a');a.href=p[1];a.textContent=p[0];li.appendChild(a);sr.appendChild(li);});
  if(!sr.children.length)sr.innerHTML='<li>No matches — try “children”, “groups” or “Christmas”.</li>';});
});})();

// Cookie choice persists (script loads in <head>: wait for DOM)
(function(){function init(){try{var c=document.getElementById('cookie');
if(localStorage.getItem('bcs-cookie')){if(c)c.remove();return;}
if(c)c.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(b){try{localStorage.setItem('bcs-cookie',b.textContent.trim().toLowerCase());}catch(e){}c.remove();}});}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();})();
// Possible v18: wizard, impact, accessibility (DOM-ready: script is in <head>)
(function(){function ready(f){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f();}
ready(function(){
var w=document.querySelector('.px3-wizard');
if(w){var ans={},step=1;
 function show(n){step=n;w.querySelectorAll('.px3-step').forEach(function(s){s.hidden=+s.dataset.wstep!==n;});
  var prog=w.querySelector('.px3-progress');if(prog)prog.textContent='Step '+n+' of 3';
  w.querySelectorAll('.px3-step button').forEach(function(b){b.setAttribute('aria-pressed','false');});}
 function result(){var r=w.querySelector('.px3-result');var msg;
  if(ans.who==='child')msg='Help for a child sounds right. <a href="#px-contact" data-prefill="Seeking help for a child">Ask for help for a child</a> or see <button type="button" data-goto-tab="child">children\u2019s support</button>.';
  else if(ans.when==='now')msg='Please call Samaritans <a href="tel:116123">116 123</a> or text SHOUT to <a href="sms:85258">85258</a> now, any time. Then <a href="#px-contact" data-prefill="Seeking help for myself">ask us for support</a> and we will call back in office hours.';
  else if(ans.what==='group')msg='A drop-in group sounds right \u2014 no booking needed, but please call 020 8427 5720 first to confirm the next session, as dates change over holidays. <button type="button" data-goto-tab="groups">See groups</button>';
  else if(ans.what==='listen')msg='Start gently: <a href="what-to-expect-1.html">listen to What to expect (5:24)</a>, then ask for support whenever you are ready.';
  else if(ans.who==='someone else')msg='Thank you for looking out for them. <a href="#px-contact" data-prefill="Referring someone">Refer someone</a> with their permission, or give them our number: <a href="tel:02084275720">020 8427 5720</a>.';
  else msg='One-to-one support sounds right. <a href="#px-contact" data-prefill="Seeking help for myself">Ask for support</a> \u2014 a trained volunteer will call you back Mon/Wed/Thu.';
  r.innerHTML='<strong>Your next step:</strong> '+msg;r.hidden=false;
  var prog=w.querySelector('.px3-progress');if(prog)prog.textContent='Your next step';
  w.querySelector('.px3-restart').hidden=false;
  w.querySelectorAll('.px3-step').forEach(function(s){s.hidden=true;});
  bindDynamic(r);}
 function bindDynamic(scope){scope.querySelectorAll('[data-goto-tab]').forEach(function(a){a.addEventListener('click',function(){
   var t=document.querySelector('[data-journey="'+a.dataset.gotoTab+'"]');if(t)t.click();
   var j=document.getElementById('px-journey');if(j)j.scrollIntoView({behavior:'smooth'});});});
  scope.querySelectorAll('[data-prefill]').forEach(function(a){a.addEventListener('click',function(){
   var sel=document.getElementById('pxWho');if(sel)sel.value=a.dataset.prefill;});});}
 w.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||b.hasAttribute('data-goto-tab'))return;
  if(b.classList.contains('px3-restart')){ans={};w.querySelector('.px3-result').hidden=true;b.hidden=true;show(1);return;}
  if(b.dataset.who){ans.who=b.dataset.who;b.setAttribute('aria-pressed','true');show(2);}
  else if(b.dataset.what){ans.what=b.dataset.what;b.setAttribute('aria-pressed','true');show(3);}
  else if(b.dataset.when){ans.when=b.dataset.when;b.setAttribute('aria-pressed','true');result();}});
 show(1);}
var imp=document.querySelector('.px3-impact');
if(imp){var txt={'10':'\u00a310 could help cover travel for a volunteer visitor.','25':'\u00a325 could help run a drop-in group session.','50':'\u00a350 could help train a new bereavement supporter.'};
 imp.addEventListener('click',function(e){var b=e.target.closest('[data-amount]');if(!b)return;
  imp.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});
  imp.querySelector('p').textContent=txt[b.dataset.amount]+' Every gift keeps support free.';});}
// Feelings chips: gentle interactive response
var feel=document.querySelector('.px3-feelings'),feelOut=document.getElementById('pxFeelingOut');
if(feel&&feelOut){var msgs={sad:'Feeling sad is okay. Lots of children feel sad when someone dies. You can cry, cuddle someone, or just be quiet \u2014 whatever helps.',
 cross:'Feeling cross is okay too. It does not make you a bad person. Stomping, scribbling, or telling a grown-up can help the cross feeling get smaller.',
 muddled:'Feeling muddled is very normal. You can ask the same question lots of times \u2014 grown-ups do not mind.',
 okay:'Feeling okay today is okay as well. It does not mean you have forgotten the person. Feelings can change, and that is normal.'};
 feel.addEventListener('click',function(e){var b=e.target.closest('[data-feeling]');if(!b)return;
  feel.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});
  feelOut.textContent=msgs[b.dataset.feeling];feelOut.hidden=false;});}
// Tab open preselects form category
var tabMap={me:'Seeking help for myself',child:'Seeking help for a child',refer:'Referring someone',involved:'Interested in volunteering'};
document.querySelectorAll('[data-journey]').forEach(function(t){t.addEventListener('click',function(){
 var v=tabMap[t.dataset.journey],sel=document.getElementById('pxWho');if(v&&sel)sel.value=v;});});
document.addEventListener('click',function(e){if(e.target.closest('[data-textsize]'))document.body.classList.toggle('px-bigtext');
var c=e.target.closest('[data-contrast]');if(c){var on=document.body.classList.toggle('px-contrast');c.setAttribute('aria-pressed',on);}});
});})();

// Possible critique fixes v20
window.BCS_HOURS={days:[1,3,4],open:9,close:15,label:'Monday, Wednesday and Thursday, 9am to 3pm',seasonalNote:'Seasonal hours override normal hours where shown; confirm before travelling.'};
document.addEventListener('DOMContentLoaded',function(){
 var design=document.documentElement.getAttribute('data-design');
 // skip link
 if(!document.querySelector('.skip-link')){var a=document.createElement('a');a.className='skip-link';a.href='#main';a.textContent='Skip to main content';document.body.insertBefore(a,document.body.firstChild);
  var m=document.querySelector('.possible-home,.band,section');if(m&&!m.id)m.id='main';}
 if(design==='original')return;
 // Static essential announcement in Possible (no rotation). In the Christmas
 // season the seasonal listening message stays; content.js applies site.json.
 var r=document.getElementById('rotmsg'),mm=new Date().getMonth();
 if(r&&mm!==11&&mm!==0)r.textContent='Free, confidential support · Office open '+BCS_HOURS.label+' · Call 020 8427 5720';
 // accessibility persist
 try{if(localStorage.getItem('bcs-bigtext')==='1')document.body.classList.add('px-bigtext');
 if(localStorage.getItem('bcs-contrast')==='1'){document.body.classList.add('px-contrast');var cb=document.querySelector('[data-contrast]');if(cb)cb.setAttribute('aria-pressed','true');}}catch(e){}
 document.addEventListener('click',function(e){
  if(e.target.closest('[data-textsize]'))setTimeout(function(){try{localStorage.setItem('bcs-bigtext',document.body.classList.contains('px-bigtext')?'1':'0')}catch(e){}},0);
  if(e.target.closest('[data-contrast]'))setTimeout(function(){try{localStorage.setItem('bcs-contrast',document.body.classList.contains('px-contrast')?'1':'0')}catch(e){}},0);
 });
 // referral fields toggle + simulated submit
 var who=document.getElementById('pxWho');
 function syncRef(){var f=document.querySelector('.px-referral-fields');if(f)f.hidden=!(who&&who.value==='Referring someone');}
 if(who){who.addEventListener('change',syncRef);syncRef();}
 document.addEventListener('click',function(e){var p=e.target.closest('[data-prefill]');if(p)setTimeout(syncRef,50);});
 var form=document.querySelector('.px2-form');
 if(form)form.addEventListener('submit',function(e){e.preventDefault();
  if(who&&who.value==='Referring someone'){var c=form.querySelector('[name=Consent]');if(c&&!c.checked){alert('Please confirm you have permission to share their details.');return;}}
  var st=form.querySelector('.px-form-status');if(st){st.hidden=false;st.textContent='Thank you — this prototype has not sent anything. In the live service we would respond within two office days using your preferred contact method.';}
 });
 // search no-results helpful state
 var si=document.getElementById('pxSearchInput'),sr=document.getElementById('pxSearchResults');
 if(si&&sr)si.addEventListener('input',function(){setTimeout(function(){if(si.value.trim()&&sr.textContent.indexOf('No matches')>-1)sr.innerHTML='<li>No results for that search. Try <a href="children-and-young-people.html">children</a>, <a href="drop-in-support-groups.html">groups</a>, <a href="blog.html">Christmas</a>, or call <a href="tel:02084275720">020 8427 5720</a>.</li>';},0);});
});


// Possible v26: tab arrow-key navigation; search overlay returns focus.
document.addEventListener('DOMContentLoaded',function(){
 var tabs=[].slice.call(document.querySelectorAll('[data-journey]'));
 tabs.forEach(function(t,i){t.addEventListener('keydown',function(e){
   var n=null;
   if(e.key==='ArrowRight')n=tabs[(i+1)%tabs.length];
   if(e.key==='ArrowLeft')n=tabs[(i-1+tabs.length)%tabs.length];
   if(e.key==='Home')n=tabs[0];
   if(e.key==='End')n=tabs[tabs.length-1];
   if(n){e.preventDefault();n.focus();n.click();}
 });});
 var lastFocus=null,ov=document.getElementById('pxSearch');
 document.addEventListener('click',function(e){
   if(e.target.closest('[data-open-search]'))lastFocus=e.target.closest('[data-open-search]');
   if(e.target.closest('[data-close-search]')&&lastFocus)lastFocus.focus();
 });
 document.addEventListener('keydown',function(e){
   if(e.key==='Escape'&&ov&&!ov.hidden&&lastFocus)lastFocus.focus();
 });
});

// Original: live open/closed status. Root cause of the 23 Dec bug: the
// Original status panel was static HTML saying 'currently closed' and no
// script ever updated it (only Possible had status logic). Hours are
// Europe/London Mon/Wed/Thu 9am-3pm, with the published Christmas
// 2026/27 overrides. Wording matches live exactly.
(function(){
  var XMAS={'2026-12-21':[10,15],'2026-12-22':null,'2026-12-23':[9,15],'2026-12-24':[11,15],
    '2026-12-25':null,'2026-12-26':null,'2026-12-27':null,'2026-12-28':null,'2026-12-29':null,
    '2026-12-30':[9,15],'2026-12-31':[11,15],'2027-01-01':null,'2027-01-02':null,'2027-01-03':null};
  function londonParts(now){
    var parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'short',
      year:'numeric',month:'2-digit',day:'2-digit',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(now);
    var o={};parts.forEach(function(p){o[p.type]=p.value;});return o;
  }
  function isOpen(now){
    var o=londonParts(now||new Date());
    var key=o.year+'-'+o.month+'-'+o.day;
    var mins=parseInt(o.hour,10)*60+parseInt(o.minute,10);
    var range;
    if(Object.prototype.hasOwnProperty.call(XMAS,key)) range=XMAS[key];
    else if(['Mon','Wed','Thu'].indexOf(o.weekday)>-1) range=[9,15];
    else range=null;
    return !!range&&mins>=range[0]*60&&mins<range[1]*60;
  }
  window.BCS_IS_OPEN=isOpen;
  function apply(){
    var el=document.querySelector('.bc-status .small-text');
    if(!el)return;
    if(isOpen()) el.innerHTML='<strong>We are open now.</strong> Call <a href="tel:02084275720">020 8427 5720</a>. If we cannot answer, leave a message and someone will call you back.';
    else el.innerHTML='<strong>We are currently closed.</strong> The office is open Monday, Wednesday and Thursday, 9am to 3pm. Call <a href="tel:02084275720">020 8427 5720</a>. Leave a message and someone will call you back.';
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();
})();

// Accessibility enhancements 23 Dec 2026: skip-link focus, burger and
// dropdown aria state, duplicate-H1 demotion, landmark labels, search
// overlay focus trap. Runtime only; no markup restructuring, so CMS
// inline-edit structural keys are unchanged.
(function(){
function ready(f){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f();}
ready(function(){
  // Skip link: move keyboard focus, not just scroll.
  var skip=document.querySelector('.skip-link');
  var main=document.getElementById('main')||document.querySelector('.possible-home,.band,section');
  if(main){if(!main.id)main.id='main';main.setAttribute('tabindex','-1');}
  if(skip&&main)skip.addEventListener('click',function(){setTimeout(function(){main.focus({preventScroll:true});},0);});
  // Landmark labels where several navs/regions compete.
  var nav=document.querySelector('header nav');
  if(nav){if(!nav.id)nav.id='site-nav';nav.setAttribute('aria-label','Main');}
  var ann=document.getElementById('announce');
  if(ann){ann.setAttribute('role','region');ann.setAttribute('aria-label','Announcements');}
  var cookie=document.getElementById('cookie');
  if(cookie){cookie.setAttribute('role','region');cookie.setAttribute('aria-label','Cookie choices');}
  var logo=document.querySelector('header a.logo');
  if(logo)logo.setAttribute('aria-label','Bereavement Care home');
  // Nav model (deep parity D2/D3): parents are click/tap/Enter/Space
  // toggles and never navigate; hover opens nothing; outside click and
  // Escape close; burger opens the full-screen mobile menu (Original)
  // with inline submenus and scroll-lock (CSS). Delegated, so it
  // survives the Possible/Original nav innerHTML swap; setup re-runs
  // on nav mutations to restore chevrons/aria after a swap.
  var burger=document.querySelector('.burger');
  function isOriginal(){return document.documentElement.getAttribute('data-design')==='original';}
  function closeMenus(except){
    document.querySelectorAll('.navitem.open').forEach(function(item){
      if(item===except)return;
      item.classList.remove('open');
      var l=item.querySelector(':scope > a');
      if(l)l.setAttribute('aria-expanded','false');
    });
  }
  function syncBurger(){
    if(!burger)return;
    var open=document.body.classList.contains('open');
    burger.setAttribute('aria-expanded',open?'true':'false');
    burger.setAttribute('aria-label',open?'Close menu':'Menu');
    /* v44: real-phone retest still showed no visible close glyph in
       v43 despite inline contrast — the lone \u00d7 character inside the
       sticky header was not visibly rendered over the fixed black menu
       (header stacking / glyph rendering), though the control worked.
       Open state is now a fixed top-right pill above the overlay with
       an SVG cross plus the word Close, all inline-styled, so no font
       glyph, stylesheet cache, header state or scroll position can
       hide it. White pill, black text: visible on the black menu. */
    if(open){
      burger.innerHTML='<svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 18 18" style="display:block;flex:0 0 auto"><path d="M2 2 L16 16 M16 2 L2 16" stroke="#161616" stroke-width="3" stroke-linecap="round" fill="none"/></svg><span aria-hidden="true" style="display:block;font-size:17px;font-weight:700;line-height:1;color:#161616;-webkit-text-fill-color:#161616">Close</span>';
      burger.style.cssText='position:fixed!important;top:12px!important;right:12px!important;z-index:9999!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:8px!important;width:auto!important;min-width:104px!important;height:48px!important;min-height:48px!important;padding:0 16px!important;margin:0!important;color:#161616!important;background:#fff!important;border:3px solid #00da8b!important;border-radius:999px!important;box-shadow:0 2px 12px rgba(0,0,0,.55)!important;opacity:1!important;visibility:visible!important;pointer-events:auto!important;cursor:pointer;-webkit-text-fill-color:#161616';
    }else{
      burger.textContent='\u2630';
      burger.style.cssText='';
    }
  }
  function closeMobile(refocus){
    if(!document.body.classList.contains('open'))return;
    document.body.classList.remove('open');closeMenus();syncBurger();
    if(refocus&&burger)burger.focus();
  }
  function setupNav(){
    if(nav){if(!nav.id)nav.id='site-nav';nav.setAttribute('aria-label','Main');}
    if(burger){burger.removeAttribute('onclick');if(nav)burger.setAttribute('aria-controls',nav.id);syncBurger();}
    document.querySelectorAll('.navitem').forEach(function(item){
      var link=item.querySelector(':scope > a'),drop=item.querySelector(':scope > .dropdown');
      if(!link||!drop)return;
      link.setAttribute('aria-haspopup','true');
      link.setAttribute('aria-expanded',item.classList.contains('open')?'true':'false');
      if(!link.querySelector(':scope > .chev')){
        var t=link.lastChild;
        if(t&&t.nodeType===3&&/\u2304\s*$/.test(t.textContent)){
          t.textContent=t.textContent.replace(/\s*\u2304\s*$/,'');
          var chev=document.createElement('span');
          chev.className='chev';chev.setAttribute('aria-hidden','true');chev.textContent='\u2304';
          link.appendChild(chev);
        }
      }
    });
    if(nav&&isOriginal()&&!nav.querySelector('.bc-nav-phone')){
      var ph=document.createElement('div');ph.className='bc-nav-phone';
      ph.innerHTML='<a href="tel:02084275720">020 8427 5720</a>';
      nav.appendChild(ph);
    }
  }
  /* Active underline by pathname (hardcoded class was wrong on
     Resources=GET HELP, Previous Conferences=HOME). */
  (function(){
    var page=(location.pathname.split('/').pop()||'index.html').toLowerCase();
    if(page===''||page==='index.html')page='index.html';
    var map={'index.html':'home','resources.html':'podcast','advanced-personal-info.html':null,'news.html':'podcast','newsletters.html':'podcast','previous-events-1.html':'podcast','previous-conferences-1.html':'podcast','conference-2020-2024.html':'podcast','video-library-1.html':'podcast','bereavement-care-book-1.html':'podcast','blog.html':'podcast','bereavement-feedback-1.html':'podcast','search.html':'search','training.html':'involved','join-our-team.html':'involved','bereavement-supporters.html':'involved','you-can-donate-here-1.html':'involved','our-donors.html':'involved','background.html':'about','trustees.html':'about','our-employees-1.html':'about','membership.html':'about','testimonials-1.html':'about','annual-report.html':'about','safeguarding-policies.html':'about','policies-gdpr-and-api.html':'about'};
    var want=Object.prototype.hasOwnProperty.call(map,page)?map[page]:'gethelp';
    document.querySelectorAll('header nav a.active').forEach(function(a){a.classList.remove('active');a.removeAttribute('aria-current');});
    var item=want?document.querySelector('header nav .navitem[data-nav="'+want+'"] > a'):null;
    if(item){item.classList.add('active');item.setAttribute('aria-current','page');}
  })();
  setupNav();
  if(nav)new MutationObserver(function(){setupNav();}).observe(nav,{childList:true});
  new MutationObserver(function(){closeMenus();if(!isOriginal())closeMobile(false);setupNav();})
    .observe(document.documentElement,{attributes:true,attributeFilter:['data-design']});
  document.addEventListener('click',function(e){
    if(burger&&e.target.closest&&e.target.closest('.burger')===burger){
      var opening=!document.body.classList.contains('open');
      document.body.classList.toggle('open');syncBurger();
      if(opening&&nav&&innerWidth<=1023){
        var first=nav.querySelector('.navitem > a');
        if(first)first.focus();
      }else if(!opening){closeMenus();}
      return;
    }
    if(!isOriginal())return;
    var parent=e.target.closest&&e.target.closest('.navitem > a');
    if(parent&&parent.parentElement.querySelector(':scope > .dropdown')){
      e.preventDefault();
      var item=parent.parentElement,was=item.classList.contains('open');
      closeMenus(item);
      item.classList.toggle('open',!was);
      parent.setAttribute('aria-expanded',!was?'true':'false');
      return;
    }
    if(!(e.target.closest&&e.target.closest('.navitem')))closeMenus();
  });
  document.addEventListener('keydown',function(e){
    if(e.key===' '&&isOriginal()){
      var parent=e.target.closest&&e.target.closest('.navitem > a');
      if(parent&&parent.parentElement.querySelector(':scope > .dropdown')){
        e.preventDefault();parent.click();return;
      }
    }
    if(e.key!=='Escape')return;
    var open=document.querySelector('.navitem.open');
    if(open){
      var l=open.querySelector(':scope > a');
      closeMenus();
      if(document.body.classList.contains('open')){if(l)l.focus();}
      else if(l)l.focus();
      return;
    }
    closeMobile(true);
  });
  document.addEventListener('focusout',function(e){
    if(document.body.classList.contains('open'))return; /* mobile menu: taps manage open state */
    var item=e.target.closest&&e.target.closest('.navitem.open');
    if(item&&!item.contains(e.relatedTarget)){
      item.classList.remove('open');
      var l=item.querySelector(':scope > a');
      if(l)l.setAttribute('aria-expanded','false');
    }
  });
  addEventListener('resize',function(){if(innerWidth>1023)closeMobile(false);});
  // Heading order (full-site axe pass 23 Dec 2026): templates inherited
  // from the builder skip levels (h1 -> h4) on ~20 pages, Possible
  // subpages show two visible H1s, and one page's H1 is hidden in
  // Original. Normalise the VISIBLE heading sequence with aria-level
  // only (no visual change, no markup restructure, pencil keys intact):
  // first visible heading is level 1, later H1s become level 2, and no
  // heading is more than one level deeper than its predecessor.
  // Headings already carrying aria-level in markup keep that as their
  // intended level. Recomputed on design switch and when content.js
  // renders lists, so both designs stay correct.
  function fixHeadings(){
    var prev=0;
    document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(function(h){
      var vis=h.offsetParent!==null||getComputedStyle(h).position==='fixed';
      if(!vis)return;
      var intended=parseInt(h.getAttribute('data-aria-level')||
        h.getAttribute('aria-level')||h.tagName.slice(1),10);
      if(!h.hasAttribute('data-aria-level'))
        h.setAttribute('data-aria-level',String(intended));
      var level=prev===0?1:Math.min(intended,prev+1);
      if(level===1&&prev!==0)level=2;
      if(level===parseInt(h.tagName.slice(1),10))h.removeAttribute('aria-level');
      else h.setAttribute('aria-level',String(level));
      prev=level;
    });
  }
  fixHeadings();
  var headingTimer=null;
  function queueHeadings(){clearTimeout(headingTimer);
    headingTimer=setTimeout(fixHeadings,50);}
  new MutationObserver(queueHeadings)
    .observe(document.documentElement,{attributes:true,attributeFilter:['data-design']});
  new MutationObserver(queueHeadings)
    .observe(document.body,{childList:true,subtree:true});
  // New-tab warnings: every target="_blank" link (PDFs, NowDonate,
  // Facebook, partner sites) announces "(opens in new tab)" to screen
  // readers. Runtime-appended as the link's last child so CMS pencil
  // keys and editor text are unaffected (content.js ignores the note);
  // links already labelled, and image-only links whose alt is the name,
  // still get the note as part of their accessible name.
  function markNewTabLinks(root){
    (root||document).querySelectorAll('a[target="_blank"]').forEach(function(a){
      if(a.querySelector(':scope > .bcs-newtab-note'))return;
      if(/opens in (a )?new tab/i.test(a.textContent))return;
      var note=document.createElement('span');
      note.className='bcs-sr-only bcs-newtab-note';
      note.textContent=' (opens in new tab)';
      a.appendChild(note);
      if(!a.getAttribute('rel'))a.setAttribute('rel','noopener');
    });
  }
  markNewTabLinks(document);
  // Rescan (debounced) on DOM changes: content.js can replace a link's
  // text (seasonal announcement), which would wipe the note, and it
  // renders download links dynamically.
  var newTabTimer=null;
  new MutationObserver(function(){
    clearTimeout(newTabTimer);
    newTabTimer=setTimeout(function(){markNewTabLinks(document);},50);
  }).observe(document.body,{childList:true,subtree:true});
  // Required-fields legend: forms mark required fields with * in the
  // label; say what that means, once per form, before the first field.
  document.querySelectorAll('form').forEach(function(form){
    if(!form.querySelector('[required]'))return;
    if(form.querySelector('.required-legend'))return;
    var legend=document.createElement('p');
    legend.className='required-legend';
    legend.textContent='Fields marked with * are required.';
    form.insertBefore(legend,form.firstChild);
  });
  // Search overlay (aria-modal): trap Tab inside, return focus on close.
  var ov=document.getElementById('pxSearch'),opener=null;
  if(ov){
    document.addEventListener('click',function(e){
      var b=e.target.closest&&e.target.closest('[data-open-search]');
      if(b)opener=b;},true);
    ov.addEventListener('keydown',function(e){
      if(e.key==='Escape'){ov.hidden=true;if(opener)opener.focus();return;}
      if(e.key!=='Tab')return;
      var f=[].slice.call(ov.querySelectorAll('a[href],button,input,select,textarea,[tabindex]'))
        .filter(function(el){return !el.disabled&&el.offsetParent!==null;});
      if(!f.length)return;
      var first=f[0],last=f[f.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    });
  }
});
})();

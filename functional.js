/* BCS functional layer (23 Dec 2026): simulated forms, in-page players,
   map embed, design persistence across internal navigation.
   Forms here NEVER send anything: no network request, no mailto, no
   Google Forms. Success state says so plainly, with real contact routes. */
(function () {
  'use strict';
  function ready(f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }
  function design() { return document.documentElement.getAttribute('data-design') || 'original'; }

  /* ---- Design persistence: internal links keep ?design= ---- */
  function rewriteLinks() {
    var d = design();
    document.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (!href || /^(https?:|mailto:|tel:|sms:|#|data:)/i.test(href)) return;
      if (!/\.html($|[?#])/.test(href)) return;
      try {
        var u = new URL(href, location.href);
        if (u.origin !== location.origin) return;
        u.searchParams.set('design', d);
        a.setAttribute('href', u.pathname.split('/').pop() + u.search + u.hash);
      } catch (e) {}
    });
  }

  /* ---- Simulated forms ---- */
  /* Single place defining each form's mode/destination. Real routing
     later is a config change here plus a destination Dave owns
     (Google Form or Worker-to-email); until then every form is
     simulated and sends nothing, whatever its markup says. */
  var FORM_CONFIG = {
    contact:   { mode: 'simulated', destination: null },
    referral:  { mode: 'simulated', destination: null },
    feedback:  { mode: 'simulated', destination: null },
    training:  { mode: 'simulated', destination: null },
    volunteer: { mode: 'simulated', destination: null },
    membership:{ mode: 'simulated', destination: null }
  };
  window.BCS_FORM_CONFIG = FORM_CONFIG;
  var HELPLINES = 'Need someone now? Samaritans <a href="tel:116123">116 123</a> (24 hours) · ' +
    'Shout: text SHOUT to <a href="sms:85258">85258</a> (24 hours) · Childline <a href="tel:08001111">0800 1111</a> (24 hours).';
  function fieldError(input, msg) {
    input.setAttribute('aria-invalid', 'true');
    var id = input.id || (input.id = 'f-' + Math.random().toString(36).slice(2, 8));
    var err = document.getElementById(id + '-err');
    if (!err) {
      err = document.createElement('p');
      err.className = 'sim-error'; err.id = id + '-err'; err.setAttribute('role', 'alert');
      input.insertAdjacentElement('afterend', err);
    }
    err.textContent = msg;
    input.setAttribute('aria-describedby', err.id);
  }
  function clearError(input) {
    input.removeAttribute('aria-invalid');
    var err = input.id && document.getElementById(input.id + '-err');
    if (err) err.remove();
  }
  function validate(form) {
    var firstBad = null;
    form.querySelectorAll('input,textarea,select').forEach(function (input) {
      if (input.type === 'hidden' || input.disabled) return;
      clearError(input);
      var v = (input.value || '').trim();
      var label = (form.querySelector('label[for="' + input.id + '"]') || {}).textContent || input.name || 'This field';
      label = label.replace(/\*/g, '').trim();
      if (input.type === 'radio') {
        if (input.required && !form.querySelector(
            'input[type="radio"][name="' + input.name + '"]:checked')) {
          if (!form.querySelector('[data-radio-err="' + input.name + '"]')) {
            fieldError(input, 'Please choose an answer to this question.');
            var e = document.getElementById(input.id + '-err');
            if (e) e.setAttribute('data-radio-err', input.name);
          }
          firstBad = firstBad || input;
        }
      } else if (input.required && input.type === 'checkbox' && !input.checked) {
        fieldError(input, 'Please tick this box so we know you have permission.');
        firstBad = firstBad || input;
      } else if (input.required && !v) {
        fieldError(input, 'Please fill in ' + label.toLowerCase() + '.');
        firstBad = firstBad || input;
      } else if (v && input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        fieldError(input, 'That email address does not look complete — please check it.');
        firstBad = firstBad || input;
      } else if (v && (input.type === 'tel' || /phone|contact number/i.test(label)) &&
                 v.replace(/[^\d]/g, '').length < 7) {
        fieldError(input, 'That phone number looks too short — please check it.');
        firstBad = firstBad || input;
      }
    });
    return firstBad;
  }
  function initForms() {
    document.querySelectorAll('form[data-sim-form]').forEach(function (form) {
      form.setAttribute('novalidate', '');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var bad = validate(form);
        var status = form.querySelector('.sim-status');
        if (bad) {
          if (!status) {
            status = document.createElement('div');
            status.className = 'sim-status'; status.setAttribute('role', 'status');
            form.appendChild(status);
          }
          status.innerHTML = '<strong>Please check the highlighted fields</strong> — ' +
            'a few answers are missing or do not look complete.';
          status.hidden = false;
          bad.focus();
          return;
        }
        if (!status) {
          status = document.createElement('div');
          status.className = 'sim-status'; status.setAttribute('role', 'status');
          form.appendChild(status);
        }
        var nameInput = form.querySelector('[name="Name"],[name="name"]');
        var first = nameInput && nameInput.value.trim() ? ' ' + nameInput.value.trim().split(/\s+/)[0] : '';
        status.innerHTML = '<strong>Thank you' + first.replace(/[<>&"]/g, '') + ' — demonstration only: nothing has been sent.</strong>' +
          '<p>This is a demonstration version of the website, so your message has not been sent to Bereavement Care and nobody will see it. ' +
          'To reach the real service, please call <a href="tel:02084275720">020 8427 5720</a> ' +
          '(office open Monday, Wednesday and Thursday, 9am to 3pm; leave a message outside those hours) or email ' +
          '<a href="mailto:admin@bereavementcareandsupport.co.uk">admin@bereavementcareandsupport.co.uk</a>.</p>' +
          '<p>' + HELPLINES + '</p>';
        status.hidden = false;
        status.setAttribute('tabindex', '-1');
        status.focus();
        form.querySelectorAll('input,textarea').forEach(function (i) {
          if (i.type !== 'checkbox') i.value = ''; else i.checked = false;
        });
      });
      form.querySelectorAll('input,textarea,select').forEach(function (input) {
        input.addEventListener('input', function () { clearError(input); });
        input.addEventListener('change', function () { clearError(input); });
      });
    });
  }

  /* ---- In-page players (click-to-load facade) ----
     Video players show the video's own poster frame with a centred
     play button, like the live Drive/Vimeo embeds; clicking loads the
     player in place. Audio/podcast players stay as pills. No visible
     fallback wording: Jon confirmed the players work (23 Dec 2026). */
  function embedUrl(href) {
    var m = href.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
    if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
    if (/player\.vimeo\.com/.test(href)) return href.replace(/&amp;/g, '&');
    if (/linkedin\.com\/embed/.test(href)) return href;
    return null;
  }
  function initPlayers() {
    document.querySelectorAll('a[data-player]').forEach(function (a) {
      var src = embedUrl(a.href);
      if (!src) return;
      var kind = a.getAttribute('data-player') || 'audio';
      var isVideo = a.getAttribute('data-kind') === 'video';
      var title = a.getAttribute('data-title') || a.textContent.trim();
      var box = document.createElement('div');
      box.className = 'bcs-player bcs-player-' + kind + (isVideo ? ' bcs-player-video' : '');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Play video: ' + title);
      if (isVideo) {
        btn.className = 'bcs-video-facade';
        var poster = a.getAttribute('data-poster');
        if (poster) {
          var img = document.createElement('img');
          img.src = poster; img.alt = ''; img.loading = 'lazy';
          btn.appendChild(img);
        } else {
          btn.classList.add('bcs-video-facade-plain');
          var cap = document.createElement('span');
          cap.className = 'bcs-video-facade-title';
          cap.textContent = title;
          btn.appendChild(cap);
        }
        var play = document.createElement('span');
        play.className = 'bcs-video-play';
        play.setAttribute('aria-hidden', 'true');
        play.innerHTML = '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
        btn.appendChild(play);
        var ratio = a.getAttribute('data-poster-ratio');
        if (ratio) { btn.style.aspectRatio = ratio; box.style.maxWidth = '420px'; }
      } else {
        btn.className = 'bcs-player-btn';
        var orig = design() === 'original';
        btn.innerHTML = orig
          ? '\uD83D\uDD0A ' + title.replace(/[<>&"]/g, '')
          : '<span aria-hidden="true">\u25B6</span> Play here: ' + title.replace(/[<>&"]/g, '');
        btn.setAttribute('aria-label', 'Play here: ' + title);
      }
      box.appendChild(btn);
      a.insertAdjacentElement('afterend', box);
      a.hidden = true;
      btn.addEventListener('click', function () {
        var frame = document.createElement('iframe');
        var url = src;
        if (/drive\.google\.com/.test(url)) url += (url.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1';
        if (/player\.vimeo\.com/.test(url)) url = url.replace('autoplay=0', 'autoplay=1');
        frame.src = url;
        frame.title = title;
        frame.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture');
        frame.setAttribute('allowfullscreen', '');
        if (btn.style.aspectRatio) frame.style.aspectRatio = btn.style.aspectRatio;
        box.classList.add('bcs-player-loaded');
        box.replaceChild(frame, btn);
      });
    });
  }

  /* ---- Map embed (click-to-load, fallback link kept) ---- */
  function initMaps() {
    document.querySelectorAll('[data-map-embed]').forEach(function (box) {
      var src = box.getAttribute('data-map-src');
      var title = box.getAttribute('data-map-title') || 'Map';
      if (!src || box.querySelector('button,iframe')) return;
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'bcs-map-btn';
      btn.textContent = 'Show map: ' + title.replace(/^Map:\s*/, '');
      box.appendChild(btn);
      btn.addEventListener('click', function () {
        var frame = document.createElement('iframe');
        frame.src = src;
        frame.title = title;
        frame.loading = 'lazy';
        frame.setAttribute('allowfullscreen', '');
        box.insertBefore(frame, btn);
        btn.remove();
        box.classList.add('bcs-map-loaded');
      });
    });
  }


  /* ---- Drop-in group finder (live presentation, 3 steps) ---- */
  function initFinder() {
    var root = document.querySelector('[data-finder]');
    if (!root) return;
    var GROUPS = [
      {area:'Mill Hill',venue:'Hartley Hall',postcode:'NW7 2JA',phone:'07773 618712',days:['Monday','Friday'],patterns:[{day:'Monday',text:'Second Monday of the month, 6.30 to 8pm'},{day:'Friday',text:'Last Friday of the month, 1.30 to 3pm'},{day:'Friday',text:"Mill Hill Men's Group, last Friday of the month, 3.30 to 5pm"}]},
      {area:'Northwood',venue:'Holy Trinity Church',postcode:'HA6 2RP',phone:'01923 822990',days:['Tuesday'],patterns:[{day:'Tuesday',text:'Third Tuesday of the month, 10am to 12 noon'}]},
      {area:'Hillingdon',venue:'Hillingdon Park Baptist Church',postcode:'UB10 9LS',phone:'07503 772428',days:['Monday'],patterns:[{day:'Monday',text:'First Monday of the month, 10 to 11.30am'}]},
      {area:'Ickenham',venue:'St Giles Church',postcode:'UB10 8LE',phone:'01895 622971',days:['Monday'],patterns:[{day:'Monday',text:'Third Monday of the month, 2 to 3.30pm'}]},
      {area:'Uxbridge Footprints',venue:"St Margaret's Church",postcode:'UB8 1AB',phone:'01895 258766',days:['Monday'],patterns:[{day:'Monday',text:'Every Monday, 10.30 to 11.30am'}]},
      {area:'Wealdstone',venue:'Holy Trinity Church',postcode:'HA3 5QX',phone:'020 8863 6131',days:['Thursday'],patterns:[{day:'Thursday',text:'Every Thursday, 10.30am to 12 noon'}]}
    ];
    var DAYS = ['Monday','Tuesday','Thursday','Friday','Any day'];
    var chosenDay = null;
    function q(sel){return root.querySelector(sel);}
    function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
    function groupsFor(day){return day==='Any day'?GROUPS.slice():GROUPS.filter(function(g){return g.days.indexOf(day)>-1;});}
    function patternsFor(g,day){if(!day||day==='Any day')return g.patterns;var m=g.patterns.filter(function(p){return p.day===day;});return m.length?m:g.patterns;}
    function directions(g){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(g.venue+', '+g.area+', '+g.postcode);}
    function showStep(n){
      [1,2,3].forEach(function(i){
        q('[data-view="'+i+'"]').hidden = i!==n;
        q('[data-step-ind="'+i+'"]').className = i<n?'done':(i===n?'current':'');
      });
      var h=q('[data-view="'+n+'"] h3'); if(h) h.focus({preventScroll:true});
    }
    function card(g,day,full){
      var c=el('article','group-card');
      c.appendChild(el('h3',null,g.area));
      c.appendChild(el('p','venue',g.venue+', '+g.postcode));
      var ul=el('ul','patterns');
      (full?g.patterns:patternsFor(g,day)).forEach(function(p){
        var li=el('li'); li.appendChild(el('strong',null,p.day+': '));
        li.appendChild(document.createTextNode(p.text)); ul.appendChild(li);
      });
      c.appendChild(ul);
      if(full){
        var pp=el('p'); pp.appendChild(document.createTextNode('Questions about this group? Call '));
        var pa=el('a',null,g.phone); pa.href='tel:'+g.phone.replace(/\s/g,''); pp.appendChild(pa);
        pp.appendChild(document.createTextNode('.')); c.appendChild(pp);
      }
      var actions=el('div','card-actions');
      var call=el('a','btn btn-call','Call '+g.phone); call.href='tel:'+g.phone.replace(/\s/g,'');
      var dir=el('a','btn btn-dir',full?'Directions to '+g.venue:'Directions');
      dir.href=directions(g); dir.target='_blank'; dir.rel='noopener';
      actions.appendChild(call); actions.appendChild(dir); c.appendChild(actions);
      if(!full){
        var view=el('button','btn btn-view','See this group in full'); view.type='button';
        view.style.marginTop='10px';
        view.addEventListener('click',function(){
          var box=q('[data-detail]'); box.innerHTML=''; box.appendChild(card(g,chosenDay,true)); showStep(3);
        });
        c.appendChild(view);
      }
      return c;
    }
    var dayList=q('[data-day-list]');
    DAYS.forEach(function(day){
      var count=groupsFor(day).length;
      var btn=el('button','day-btn'); btn.type='button';
      btn.appendChild(el('span','day-name',day==='Any day'?'Any day':day+'s'));
      btn.appendChild(el('span','day-count',day==='Any day'?'See all '+count+' groups':count+(count===1?' group':' groups')));
      btn.addEventListener('click',function(){
        chosenDay=day;
        var matches=groupsFor(day);
        var intro=q('[data-results-intro]'), note=q('[data-no-match]'), list=q('[data-group-list]');
        list.innerHTML=''; note.hidden=true;
        if(!matches.length){
          intro.textContent='There is no group on '+day+'s.';
          note.hidden=false;
          note.textContent='Here are all our groups instead, on other days. Or call Bereavement Care on 020 8427 5720, office hours Monday, Wednesday and Thursday, 9am to 3pm, and we will help you find one that suits you.';
          matches=GROUPS.slice();
        } else if(day==='Any day'){
          intro.textContent='All '+matches.length+' of our groups meet on different days. Tap a group to see it in full.';
        } else {
          intro.textContent=matches.length+(matches.length===1?' group meets':' groups meet')+' on '+day+'s. Tap a group to see it in full.';
        }
        matches.forEach(function(g){list.appendChild(card(g,day,false));});
        showStep(2);
      });
      dayList.appendChild(btn);
    });
    q('[data-back="2"]').addEventListener('click',function(){showStep(1);});
    q('[data-back="3"]').addEventListener('click',function(){showStep(2);});
    root.querySelectorAll('[data-again]').forEach(function(b){
      b.addEventListener('click',function(){chosenDay=null;showStep(1);});
    });
  }

  /* ---- Group map day filter ---- */
  function initGroupMap() {
    var root = document.querySelector('[data-group-map]');
    if (!root) return;
    root.querySelectorAll('[data-map-day]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        root.querySelectorAll('[data-map-day]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        var day = btn.getAttribute('data-map-day');
        root.querySelectorAll('[data-days]').forEach(function (li) {
          li.hidden = day !== 'all' && li.getAttribute('data-days').split(' ').indexOf(day) === -1;
        });
      });
    });
  }

  ready(function () {
    rewriteLinks();
    initForms();
    initPlayers();
    initMaps();
    initFinder();
    initGroupMap();
    // Hide past events (live widgets do the same via data-end)
    var today = new Date(); today.setHours(0,0,0,0);
    document.querySelectorAll('[data-end]').forEach(function (el) {
      if (new Date(el.getAttribute('data-end') + 'T23:59:59') < today) el.hidden = true;
    });
    new MutationObserver(function () { rewriteLinks(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-design'] });
  });
})();

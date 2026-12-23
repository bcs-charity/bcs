/* BCS CMS content layer: structured data (content/site.json) rendered into
   the existing design. Design markup stays untouched; editors only change
   data. Also receives draft content from the admin preview via postMessage. */
(function () {
  'use strict';
  var base = document.currentScript ? document.currentScript.src.replace(/content\.js.*$/, '') : '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inSeason(s) {
    if (!s || !s.enabled || !s.start || !s.end) return false;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    return today >= new Date(s.start + 'T00:00:00') && today <= new Date(s.end + 'T23:59:59');
  }
  function setText(sel, val) { document.querySelectorAll(sel).forEach(function (el) { if (val) el.textContent = val; }); }

  // --- Inline editing: every text/image/link element is addressable ---
  var INLINE_SEL='h1,h2,h3,h4,h5,h6,p,li,a,button,span,td,th,label,figcaption,blockquote,summary,dt,dd,img,input,textarea,select,option,div';
  function directText(el){var t='';el.childNodes.forEach(function(n){if(n.nodeType===3)t+=n.textContent;});return t.trim();}
  // Runtime-inserted accessibility/UI elements are transparent to pencil
  // keys: inserting them must never shift an existing override's key.
  function keyIgnored(x){return x.classList.contains('bcs-pencil')||
    x.classList.contains('bcs-newtab-note')||x.classList.contains('skip-link')||
    x.classList.contains('design-switcher')||x.classList.contains('required-legend');}
  function keyFor(el){
    var parts=[],node=el;
    while(node&&node!==document.body){var p=node.parentNode;if(!p)break;
      // <main> (added 23 Dec 2026 for the landmark) is transparent here:
      // keys are computed as if its children were still body children, so
      // pencil-edit keys from before the wrapper still match.
      if(node.tagName==='MAIN'){node=p;continue;}
      var sibs=Array.prototype.filter.call(p.children,function(x){return !keyIgnored(x);});var idx=sibs.indexOf(node);
      if(p===document.body){var m=sibs.filter(function(x){return x.tagName==='MAIN';})[0];
        if(m&&idx>sibs.indexOf(m))idx+=m.children.length-1;}
      else if(p.tagName==='MAIN'){var bs=Array.prototype.filter.call(document.body.children,function(x){return !keyIgnored(x);});idx+=bs.indexOf(p);}
      parts.unshift(node.tagName.toLowerCase()+':'+idx);node=p;}
    return parts.join('/');
  }
  function inlineCandidates(){
    var all=Array.prototype.slice.call(document.querySelectorAll(INLINE_SEL));
    var cands=all.filter(function(el){
      if(el.closest('.bcs-inline-ui')||el.closest('script,style,noscript'))return false;
      if(el.classList.contains('bcs-newtab-note')||el.classList.contains('required-legend')||
         el.classList.contains('skip-link'))return false;
      if(el.tagName==='IMG')return !!el.getAttribute('src');
      if(el.tagName==='INPUT'||el.tagName==='TEXTAREA')return el.type!=='hidden';
      if(el.tagName==='DIV'){ // only leaf-ish divs with direct text and no block children
        if(!directText(el))return false;
        return !el.querySelector('p,h1,h2,h3,h4,h5,h6,ul,ol,table,section,article,form,div');
      }
      return directText(el).length>0;
    });
    // Dedupe parent/child with identical text: keep the more specific (link/button/heading), else parent.
    return cands.filter(function(el){
      return !cands.some(function(other){
        if(other===el||!el.contains(other))return false;
        if((el.textContent||'').trim()!==(other.textContent||'').trim())return false;
        return /^(A|BUTTON|H1|H2|H3|H4|H5|H6)$/.test(other.tagName)||el.tagName==='SPAN'||el.tagName==='DIV';
      });
    });
  }
  function pageName(){var p=location.pathname.split('/').pop();return p||'index.html';}
  function applyInline(c){
    var map=c&&c.inline&&c.inline[pageName()];if(!map)return;
    inlineCandidates().forEach(function(el){
      var o=map[keyFor(el)];if(!o)return;
      if(el.tagName==='IMG'){if(o.src)el.src=o.src;if(o.alt!=null)el.alt=o.alt;return;}
      if(el.tagName==='INPUT'||el.tagName==='TEXTAREA'){if(o.ph!=null)el.placeholder=o.ph;if(o.t!=null&&el.tagName==='TEXTAREA')el.value=o.t;return;}
      if(o.h!=null)el.innerHTML=o.h;else if(o.t!=null)el.textContent=o.t;
      if(el.tagName==='A'&&o.href)el.href=o.href;
    });
  }
  window.BCS_INLINE={candidates:inlineCandidates,keyFor:keyFor,pageName:pageName,applyInline:applyInline,directText:directText};
  function apply(c, highlight) {
    if (!c) return;
    // Announcement bar: seasonal message wins while in its date range.
    var msg = document.getElementById('rotmsg');
    if (msg) {
      if (inSeason(c.seasonal)) msg.textContent = c.seasonal.text ? c.seasonal.title + ' — ' + c.seasonal.text : c.seasonal.title;
      else if (c.announcement && c.announcement.enabled) msg.textContent = c.announcement.text;
    }
    if (c.hours) { setText('[data-cms="hours-label"]', c.hours.label); setText('[data-cms="hours-note"]', c.hours.note); }
    if (c.contact) {
      setText('[data-cms="phone"]', c.contact.phone);
      setText('[data-cms="email"]', c.contact.email);
      setText('[data-cms="address"]', c.contact.address);
      document.querySelectorAll('a[data-cms-tel]').forEach(function (a) { a.href = 'tel:' + c.contact.phone.replace(/[^+\d]/g, ''); });
      document.querySelectorAll('a[data-cms-mail]').forEach(function (a) { a.href = 'mailto:' + c.contact.email; });
    }
    if (c.longText) setText('[data-cms="about"]', c.longText.about);
    // Groups / events / trustees lists (only where a container exists).
    [['groups', 'group'], ['events', 'event'], ['trustees', 'trustee'], ['training', 'training']].forEach(function (pair) {
      document.querySelectorAll('[data-cms-list="' + pair[0] + '"]').forEach(function (box) {
        var items = c[pair[0]] || [];
        if (!items.length) return;
        box.innerHTML = items.map(function (it) {
          return '<article class="cms-item"><h3>' + esc(it.name) + '</h3>' +
            (it.when ? '<p><strong>When:</strong> ' + esc(it.when) + '</p>' : '') +
            (it.where ? '<p><strong>Where:</strong> ' + esc(it.where) + '</p>' : '') +
            (it.role ? '<p>' + esc(it.role) + '</p>' : '') +
            (it.description ? '<p>' + esc(it.description) + '</p>' : '') + '</article>';
        }).join('');
      });
    });
    // Section visibility / order (Advanced tier).
    if (Array.isArray(c.sections)) {
      var parent = null;
      c.sections.forEach(function (s) {
        var head = document.getElementById(s.id);
        var sec = head ? head.closest('section') : document.querySelector('[data-cms-section="' + s.id + '"]');
        if (!sec) return;
        sec.style.display = s.visible === false ? 'none' : '';
        if (!parent) parent = sec.parentNode;
        if (parent && sec.parentNode === parent) parent.appendChild(sec);
      });
    }

    // Page title / description (Advanced: search-engine wording).
    var seo = c.seo && c.seo[pageName()];
    if (seo) {
      if (seo.title) document.title = seo.title;
      var md = document.querySelector('meta[name="description"]');
      if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); }
      if (seo.description) md.content = seo.description;
    }
    // Form wording (headings/intros/buttons only; forms stay simulated).
    if (c.forms) Object.keys(c.forms).forEach(function (key) {
      var f = c.forms[key] || {};
      document.querySelectorAll('[data-cms-form="' + key + '"]').forEach(function (box) {
        var h = box.querySelector('[data-cms-form-heading]');
        var intro = box.querySelector('[data-cms-form-intro]');
        var btn = box.querySelector('button[type="submit"]');
        if (h && f.heading) h.textContent = f.heading;
        if (intro && f.intro) intro.textContent = f.intro;
        if (btn && f.button) btn.textContent = f.button;
      });
    });
    // Downloads list (Advanced: links & downloads manager).
    if (Array.isArray(c.downloads)) document.querySelectorAll('[data-cms-downloads]').forEach(function (box) {
      if (!c.downloads.length) return;
      box.innerHTML = '<ul class="doc-list">' + c.downloads.map(function (d) {
        return '<li><a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + esc(d.label) + '</a></li>';
      }).join('') + '</ul>';
    });
    // Picture slots (Advanced: picture replacement with alt text).
    if (c.media) Object.keys(c.media).forEach(function (slot) {
      var m = c.media[slot] || {};
      document.querySelectorAll('[data-cms-img="' + slot + '"]').forEach(function (img) {
        if (m.src) img.src = m.src;
        if (m.alt != null) img.alt = m.alt;
      });
    });
    // Menu / footer order (Advanced): reorder by visible label.
    [['navOrder', 'header nav'], ['footerOrder', 'footer .footlinks']].forEach(function (pair) {
      var order = c[pair[0]];
      if (!Array.isArray(order) || !order.length) return;
      var box = document.querySelector(pair[1]);
      if (!box) return;
      var items = Array.prototype.slice.call(box.children);
      order.forEach(function (label) {
        var hit = items.filter(function (el) {
          return (el.textContent || '').trim().toLowerCase().indexOf(String(label).toLowerCase()) === 0;
        })[0];
        if (hit) box.appendChild(hit);
      });
    });
    if (highlight) {
      document.querySelectorAll('[data-cms]').forEach(function (el) {
        el.style.outline = '3px solid #f2b705'; el.style.outlineOffset = '2px';
      });
      var bar = document.getElementById('announce');
      if (bar) { bar.style.outline = '3px solid #f2b705'; }
    }
    applyInline(c);
    window.BCS_CONTENT = c;
  }
  fetch(base + 'content/site.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (c) { if (c) apply(c, false); })
    .catch(function () { /* static fallback content remains */ });
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'bcs-cms-preview') apply(e.data.content, true);
  });
})();

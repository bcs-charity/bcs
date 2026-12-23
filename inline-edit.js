/* BCS inline editing: signed-in editors browse the real pages and tap a
   pencil on any element to edit it in place. Visitors see nothing: this
   script exits immediately unless edit mode was switched on (admin link
   ?edit=1, remembered on this device). Publishing goes through the same
   Cloudflare worker as the admin CMS; overrides live in content/site.json
   under "inline" and are applied for everyone by content.js. */
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  if (params.get('edit') === '1') localStorage.setItem('bcs-edit-mode', '1');
  if (params.get('edit') === '0') localStorage.removeItem('bcs-edit-mode');
  if (localStorage.getItem('bcs-edit-mode') !== '1') return;

  var cfg = window.BCS_CMS_CONFIG || {};
  var CLIENT_ID = cfg.googleClientId || '117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com';
  var BROKER = cfg.brokerUrl || 'https://bcs-cms.jlscott-uk.workers.dev';
  var ALLOW = (cfg.allowlist || ['davescott121@gmail.com', 'jlscott.uk@gmail.com'])
    .map(function (s) { return s.toLowerCase(); });
  var base = document.currentScript ? document.currentScript.src.replace(/inline-edit\.js.*$/, '') : '';

  var css = document.createElement('style');
  css.textContent =
    '.bcs-pencil{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;margin-left:5px;' +
    'border-radius:50%;border:1px solid #7a5b00;background:#f2b705;color:#231a00;font-size:16px;line-height:1;' +
    'cursor:pointer;vertical-align:middle;flex:none;z-index:5}.bcs-pencil:hover{background:#ffd23e}' +
    '.bcs-edited{outline:2px dashed #f2b705!important;outline-offset:2px}' +
    '#bcs-toolbar{position:fixed;right:14px;bottom:76px;z-index:99999;background:#1e3a5f;' +
    'color:#fff;border-radius:18px;padding:12px 14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;' +
    'justify-content:center;box-shadow:0 8px 30px rgba(0,0,0,.35);font:14px/1.4 system-ui,sans-serif;max-width:min(420px,94vw)}' +
    '#bcs-toolbar.bcs-collapsed{padding:0;background:none;box-shadow:none}' +
    '#bcs-toolbar .bcs-pill{display:inline-flex;align-items:center;gap:7px;background:#1e3a5f;color:#fff!important;' +
    'border-radius:999px;padding:11px 16px;box-shadow:0 8px 26px rgba(0,0,0,.35);font-weight:700}' +
    '#bcs-toolbar .bcs-dot{width:9px;height:9px;border-radius:50%;background:#f2b705;flex:none}' +
    '#bcs-toolbar .bcs-dot.on{background:#35d07f}' +
    '#bcs-toolbar .bcs-badge{background:#f2b705;color:#231a00;border-radius:999px;padding:1px 8px;font-size:16px}' +
    '#bcs-toolbar button{background:#fff;color:#1e3a5f;border:0;border-radius:9px;padding:10px 15px;min-height:44px;font-weight:600;cursor:pointer}' +
    '#bcs-toolbar button:disabled{opacity:.45;cursor:default}' +
    '#bcs-toolbar .bcs-publish{background:#f2b705;color:#231a00}' +
    '#bcs-modal{position:fixed;inset:0;z-index:100000;background:rgba(10,20,40,.55);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '#bcs-modal .box{background:#fff;color:#17233a;border-radius:16px;padding:20px;width:min(560px,96vw);font:15px/1.5 system-ui,sans-serif}' +
    '#bcs-modal textarea,#bcs-modal input{width:100%;box-sizing:border-box;padding:10px;border:1px solid #b9c4d6;border-radius:9px;font:inherit;margin:6px 0 12px}' +
    '#bcs-modal .row{display:flex;gap:8px;justify-content:flex-end}' +
    '#bcs-modal button{border:0;border-radius:9px;padding:12px 18px;min-height:48px;font-weight:600;cursor:pointer;background:#e8eef7;color:#1e3a5f}' +
    '#bcs-modal img.preview{max-width:100%;border-radius:12px;margin:4px 0 12px}' +
    '#bcs-modal .save{background:#f2b705;color:#231a00}';
  document.head.appendChild(css);

  function token() { return sessionStorage.getItem('bcs-id-token') || ''; }
  function tokenInfo() {
    try {
      var p = JSON.parse(atob(token().split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (p.exp * 1000 < Date.now()) return null;
      if (ALLOW.indexOf((p.email || '').toLowerCase()) < 0) return null;
      return p;
    } catch (e) { return null; }
  }
  function draft() { try { return JSON.parse(localStorage.getItem('bcs-inline-draft') || '{}'); } catch (e) { return {}; } }
  function saveDraft(d) { localStorage.setItem('bcs-inline-draft', JSON.stringify(d)); }
  function draftCount() {
    var d = draft(), n = 0;
    Object.keys(d).forEach(function (p) { n += Object.keys(d[p]).length; });
    return n;
  }

  var bar = document.createElement('div');
  bar.id = 'bcs-toolbar'; bar.className = 'bcs-inline-ui';
  document.body.appendChild(bar);

  var expanded = sessionStorage.getItem('bcs-toolbar-open') === '1';
  function renderBar(msg) {
    var info = tokenInfo(), n = draftCount();
    bar.classList.toggle('bcs-collapsed', !expanded);
    if (!expanded) {
      bar.innerHTML = '<button class="bcs-pill" id="bcs-expand" aria-expanded="false" aria-label="Open edit menu">' +
        '<span class="bcs-dot' + (info ? ' on' : '') + '"></span>✏️ Edit' +
        (n ? '<span class="bcs-badge">' + n + '</span>' : '') + '</button>';
      bar.querySelector('#bcs-expand').onclick = function () {
        expanded = true; sessionStorage.setItem('bcs-toolbar-open', '1'); renderBar(msg);
      };
      return;
    }
    bar.innerHTML = '<strong>✏️ Edit mode</strong>' +
      (info ? '<span>' + info.email + '</span>' : '<span id="bcs-signin"></span>') +
      '<span>' + (msg || (n ? n + ' unpublished change' + (n > 1 ? 's' : '') : 'Tap a pencil to edit')) + '</span>' +
      '<button class="bcs-publish" id="bcs-pub"' + (n && info ? '' : ' disabled') + '>Publish</button>' +
      '<button id="bcs-undo"' + (sessionStorage.getItem('bcs-inline-prev') && info ? '' : ' disabled') + '>Undo publish</button>' +
      '<button id="bcs-discard"' + (n ? '' : ' disabled') + '>Discard</button>' +
      '<a href="' + base + 'admin/" style="color:#ffd23e;font-weight:600">Admin</a>' +
      '<button id="bcs-exit">Exit</button>' +
      '<button id="bcs-collapse" aria-expanded="true" aria-label="Collapse edit menu">▾</button>';
    if (!info) loadGis();
    bar.querySelector('#bcs-pub').onclick = publish;
    bar.querySelector('#bcs-undo').onclick = undo;
    bar.querySelector('#bcs-discard').onclick = function () {
      if (!window.confirm('Throw away your unpublished pencil changes? The live website will not change.')) return;
      localStorage.removeItem('bcs-inline-draft'); location.reload();
    };
    bar.querySelector('#bcs-collapse').onclick = function () {
      expanded = false; sessionStorage.removeItem('bcs-toolbar-open'); renderBar();
    };
    bar.querySelector('#bcs-exit').onclick = function () {
      localStorage.removeItem('bcs-edit-mode');
      location.href = location.pathname + location.hash;
    };
  }

  function loadGis() {
    function init() {
      if (!window.google || !google.accounts) return;
      google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: function (resp) {
          sessionStorage.setItem('bcs-id-token', resp.credential);
          if (!tokenInfo()) { renderBar('That account is not an authorised editor'); return; }
          renderBar('Signed in — tap a pencil to edit');
        }
      });
      var slot = document.getElementById('bcs-signin');
      if (slot) google.accounts.id.renderButton(slot, { theme: 'filled_blue', size: 'medium', text: 'signin_with' });
    }
    if (window.google && google.accounts) { init(); return; }
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = init;
    document.head.appendChild(s);
  }

  function openEditor(el) {
    var page = window.BCS_INLINE.pageName(), key = window.BCS_INLINE.keyFor(el);
    var isImg = el.tagName === 'IMG', isLink = el.tagName === 'A';
    var isField = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA';
    var complex = !isImg && !isField && el.children.length > 0;
    var modal = document.createElement('div');
    modal.id = 'bcs-modal'; modal.className = 'bcs-inline-ui';
    var mainVal = isImg ? el.getAttribute('src') : isField ? (el.placeholder || '') :
      complex ? el.innerHTML.replace(/<button[^>]*bcs-pencil[\s\S]*?<\/button>/g,'') : el.textContent.replace(/✏️/g,'').trim();
    modal.innerHTML = '<div class="box"><h3 style="margin:0 0 4px">Change this ' +
      (isImg ? 'picture' : isLink ? 'link' : isField ? 'hint' : 'text') + '</h3>' +
      '<p style="margin:0;color:#5a6a85">On the “' + document.title.replace(/\s*\|.*$/, '') + '” page.' +
      (complex ? ' This part contains links or formatting — if it looks like code, press Cancel and ask Jon.' : '') +
      ' Your change is saved as a draft first; nothing goes live until you press Publish.</p>' +
      (isImg ? '<img class="preview" id="bcs-preview" alt="Preview of the new picture">' +
        '<label>Upload a new picture from this phone or computer' +
        '<input type="file" id="bcs-file" accept="image/jpeg,image/png,image/webp"></label>' +
        '<p style="margin:0 0 8px;color:#5a6a85">The picture is shrunk for the website ' +
        'and location information hidden in phone photos is removed. You will see it ' +
        'in place on the page before anything goes live.</p>' : '') +
      '<label>' + (isImg ? 'Or picture address (already on the website)' : isField ? 'Hint words shown in the box' : 'Words') +
      '<textarea id="bcs-val" rows="4"></textarea></label>' +
      (isImg ? '<label>Picture description (for people who cannot see it) *<input id="bcs-alt"></label>' +
        '<p style="margin:0 0 8px;color:#5a6a85">Fields marked with * are required.</p>' : '') +
      (isLink ? '<label>Where the link goes<input id="bcs-href"></label>' : '') +
      '<p id="bcs-upload-status" role="status" style="margin:0 0 8px"></p>' +
      '<div class="row"><button id="bcs-cancel">Cancel</button>' +
      '<button id="bcs-reset">Reset to original</button>' +
      (isImg ? '<button class="save" id="bcs-upload" disabled>Upload and publish picture</button>' : '') +
      '<button class="save" id="bcs-save">Save change</button></div></div>';
    document.body.appendChild(modal);
    modal.querySelector('#bcs-val').value = mainVal;
    var prepared = null, preparedName = '', published = false;
    var origSrc = isImg ? el.getAttribute('src') : null, origAlt = isImg ? el.alt : null;
    if (isImg) {
      modal.querySelector('#bcs-alt').value = el.alt || '';
      var prev = modal.querySelector('#bcs-preview');
      prev.src = mainVal;
      modal.querySelector('#bcs-val').addEventListener('input', function () { prev.src = this.value.trim(); });
      var upStatus = function (msg) {
        modal.querySelector('#bcs-upload-status').textContent = msg;
      };
      modal.querySelector('#bcs-file').addEventListener('change', function () {
        var file = this.files[0];
        prepared = null;
        modal.querySelector('#bcs-upload').disabled = true;
        if (!file) return;
        preparedName = file.name;
        upStatus('Preparing picture…');
        preparePicture(file).then(function (p) {
          prepared = p;
          prev.src = p.dataUrl;
          // Preview in place on the real page; Cancel restores it.
          el.src = p.dataUrl;
          modal.querySelector('#bcs-upload').disabled = false;
          upStatus('Previewing in place on the page (' + p.width + ' × ' +
            p.height + '). Describe it, then Upload and publish. ' +
            'Nothing is live yet.');
          if (!modal.querySelector('#bcs-alt').value.trim())
            modal.querySelector('#bcs-alt').focus();
        }).catch(function (e) { upStatus(e.message); });
      });
      modal.querySelector('#bcs-upload').onclick = function () {
        if (!prepared) return;
        var alt = modal.querySelector('#bcs-alt').value.trim();
        if (alt.length < 3) {
          upStatus('Please describe the picture first, for people who cannot see it.');
          modal.querySelector('#bcs-alt').focus(); return;
        }
        if (!tokenInfo()) {
          upStatus('Sign in with Google first (in the Edit menu), then try again.');
          return;
        }
        if (!window.confirm('Upload and publish this picture? Visitors ' +
            'will see it within a minute or two, and Undo publish reverses it.'))
          return;
        upStatus('Uploading…');
        // Remember the pre-upload words so Undo publish works exactly
        // as it does for pencil publishes.
        fetch(base + 'content/site.json', { cache: 'no-cache' })
          .then(function (r) { return r.text(); })
          .then(function (prevText) {
            return postUpload({
              alt: alt, filename: preparedName,
              dataBase64: prepared.dataBase64,
              target: { type: 'inline', page: page, key: key }
            }).then(function (j) {
              sessionStorage.setItem('bcs-inline-prev', prevText);
              var d = draft();
              if (d[page]) { delete d[page][key]; saveDraft(d); }
              published = true;
              el.alt = j.alt;
              // Keep local copy until Pages serves new file (avoid broken image)
              el.src = prepared.dataUrl;
              (function poll(n){
                var probe=new Image();
                probe.onload=function(){ el.src=j.path; renderBar('Picture published ✓ — now live'); };
                probe.onerror=function(){ if(n<60) setTimeout(function(){poll(n+1);},5000); };
                probe.src=j.path+(j.path.indexOf('?')<0?'?':'&')+'bcs-publish-check='+Date.now();
              })(0);
              close(); expanded = true;
              renderBar('Picture published ✓ — live in about a minute');
            });
          })
          .catch(function (e) { upStatus('⚠ ' + e.message); });
      };
    }
    if (isLink) modal.querySelector('#bcs-href').value = el.getAttribute('href') || '';
    modal.querySelector('#bcs-val').focus();
    function close() {
      // Cancelling an unpublished upload preview restores the picture.
      if (isImg && prepared && !published) { el.src = origSrc; el.alt = origAlt; }
      modal.remove();
    }
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    modal.querySelector('#bcs-cancel').onclick = close;
    modal.querySelector('#bcs-reset').onclick = function () {
      if (!window.confirm('Put this back to the original? Your draft change to it will be removed.')) return;
      var d = draft(); if (d[page]) delete d[page][key]; saveDraft(d); close(); location.reload();
    };
    modal.querySelector('#bcs-save').onclick = function () {
      var v = modal.querySelector('#bcs-val').value, o = {};
      if (isImg && modal.querySelector('#bcs-alt').value.trim().length < 3) {
        modal.querySelector('#bcs-upload-status').textContent =
          'Please describe the picture first, for people who cannot see it.';
        modal.querySelector('#bcs-alt').focus(); return;
      }
      if (isImg) { o.src = v.trim(); o.alt = modal.querySelector('#bcs-alt').value; el.src = o.src; el.alt = o.alt; }
      else if (isField) { o.ph = v; el.placeholder = v; }
      else if (complex) { o.h = v; el.innerHTML = v; }
      else { o.t = v; el.textContent = v; }
      if (isLink) { o.href = modal.querySelector('#bcs-href').value.trim(); el.href = o.href; }
      var d = draft(); d[page] = d[page] || {}; d[page][key] = o; saveDraft(d);
      el.classList.add('bcs-edited'); close(); expanded=true;renderBar('Saved as draft — nothing live yet. Publish when ready');
    };
  }

  function addPencils() {
    if (!window.BCS_INLINE) return 0;
    var page = window.BCS_INLINE.pageName(), d = draft();
    var cands = window.BCS_INLINE.candidates(), n = 0;
    cands.forEach(function (el) {
      if (el.querySelector(':scope > .bcs-pencil') || (el.nextElementSibling&&el.nextElementSibling.classList.contains('bcs-pencil'))) return;
      n++;
      if (d[page] && d[page][window.BCS_INLINE.keyFor(el)]) el.classList.add('bcs-edited');
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'bcs-pencil bcs-inline-ui'; b.textContent = '✏️';
      b.title = 'Edit this'; b.setAttribute('aria-label', 'Edit this element');
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openEditor(el); });
      if (el.tagName === 'IMG' || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'OPTION') {
        el.insertAdjacentElement('afterend', b);
      } else el.appendChild(b);
    });
    return n;
  }

  /* Shrink + re-encode before upload (max 1600px; JPEG unless the PNG
     has transparency). Strips EXIF/GPS metadata. The worker re-validates
     magic bytes, size and dimensions server-side regardless. */
  function preparePicture(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type))
      return Promise.reject(new Error('That file is not a JPEG, PNG or WebP picture.'));
    if (file.size > 25 * 1024 * 1024)
      return Promise.reject(new Error('That picture file is very large. Please choose a smaller one.'));
    var url = URL.createObjectURL(file);
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
          var w = Math.max(1, Math.round(img.naturalWidth * scale));
          var h = Math.max(1, Math.round(img.naturalHeight * scale));
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          var hasAlpha = false;
          if (file.type === 'image/png') {
            var data = ctx.getImageData(0, 0, w, h).data;
            for (var i = 3; i < data.length; i += 16)
              if (data[i] < 250) { hasAlpha = true; break; }
          }
          canvas.toBlob(function (blob) {
            URL.revokeObjectURL(url);
            if (!blob) { reject(new Error('That picture could not be read.')); return; }
            var reader = new FileReader();
            reader.onload = function () {
              resolve({ dataBase64: String(reader.result).split(',')[1],
                dataUrl: String(reader.result), width: w, height: h });
            };
            reader.onerror = function () { reject(new Error('That picture could not be read.')); };
            reader.readAsDataURL(blob);
          }, hasAlpha ? 'image/png' : 'image/jpeg', 0.87);
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('That picture could not be read. Please try another.'));
      };
      img.src = url;
    });
  }

  function postUpload(payload) {
    return fetch(BROKER + '/upload-picture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || ('Upload failed (' + r.status + ')'));
        return j;
      });
    });
  }

  function postPublish(content, message) {
    return fetch(BROKER + '/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
      body: JSON.stringify({ path: 'content/site.json', content: content, message: message })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || ('Publish failed (' + r.status + ')'));
        return j;
      });
    });
  }

  function publish() {
    var d0 = draft(), pages = Object.keys(d0), n = draftCount();
    if (!window.confirm('Publish ' + n + ' change' + (n > 1 ? 's' : '') +
      ' on ' + pages.length + ' page' + (pages.length > 1 ? 's' : '') +
      '? Visitors will see them within a minute or two, and you can undo afterwards.')) return;
    renderBar('Publishing…');
    fetch(base + 'content/site.json', { cache: 'no-cache' })
      .then(function (r) { return r.text(); })
      .then(function (prevText) {
        var site = JSON.parse(prevText), d = draft();
        site.inline = site.inline || {};
        Object.keys(d).forEach(function (p) {
          site.inline[p] = site.inline[p] || {};
          Object.keys(d[p]).forEach(function (k) { site.inline[p][k] = d[p][k]; });
        });
        return postPublish(JSON.stringify(site, null, 2) + '\n', 'Inline edit publish')
          .then(function () {
            sessionStorage.setItem('bcs-inline-prev', prevText);
            localStorage.removeItem('bcs-inline-draft');
            renderBar('Published ✓ — live in about a minute');
          });
      })
      .catch(function (e) { renderBar('⚠ ' + e.message); });
  }

  function undo() {
    var prev = sessionStorage.getItem('bcs-inline-prev');
    if (!prev) return;
    if (!window.confirm('Undo your last publish? The website words go back to how they were before it.')) return;
    renderBar('Undoing…');
    postPublish(prev, 'Inline edit undo')
      .then(function () {
        sessionStorage.removeItem('bcs-inline-prev');
        renderBar('Undone ✓ — reloading');
        setTimeout(function () { location.reload(); }, 1500);
      })
      .catch(function (e) { renderBar('⚠ ' + e.message); });
  }

  function start() {
    var n = addPencils();
    // Re-apply draft so unpublished edits show in place (preview).
    var d = draft();
    if (window.BCS_INLINE && d[window.BCS_INLINE.pageName()]) {
      window.BCS_INLINE.applyInline({ inline: d });
      addPencils();
    }
    renderBar(tokenInfo() ? undefined : 'Sign in to publish — pencils work for preview');
    window.BCS_INLINE_COUNT = n;
    // Design variant switches / dynamic sections: keep pencils topped up.
    var t;
    new MutationObserver(function () {
      clearTimeout(t); t = setTimeout(addPencils, 400);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 600); });
  else setTimeout(start, 600);
})();

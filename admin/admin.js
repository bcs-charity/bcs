/* BCS CMS admin. Google sign-in + allowlist gate; everyday + guided
   advanced editing; autosaved drafts; in-context before/after preview at
   phone/desktop widths; publish = commit via broker; undo/restore.
   Security: the allowlist here only gates the UI. Real enforcement is in
   cms-worker (verifies the Google ID token server-side). No token box. */
(function () {
  'use strict';
  var cfg = window.BCS_CMS_CONFIG || {};
  if (!cfg.brokerUrl) cfg.brokerUrl = 'https://bcs-cms.jlscott-uk.workers.dev';
  if (!cfg.allowlist) cfg.allowlist = ['davescott121@gmail.com', 'jlscott.uk@gmail.com'];
  cfg.repo = cfg.repo || 'bcs-charity/bcs'; cfg.branch = cfg.branch || 'main';
  cfg.contentPath = cfg.contentPath || 'content/site.json';
  var state = { user: null, idToken: null, live: null, draft: null, sha: null };
  var $ = function (id) { return document.getElementById(id); };
  var PAGES = [
    ['index.html', 'Homepage'], ['contact-us-1.html', 'Contact Us'],
    ['how-we-can-help-you.html', 'How we can help you (incl. Remembered podcasts)'],
    ['drop-in-support-groups.html', 'Drop-in support groups'],
    ['children-and-young-people.html', 'Children & young people'],
    ['childrens-visitors-1.html', "Children's visitors"],
    ['visits-and-referrals.html', 'Visits & referrals'],
    ['what-to-expect-1.html', 'What to expect'], ['faqs.html', 'FAQs'],
    ['bereavement-support-1.html', 'Bereavement support (one-to-one)'],
    ['resources.html', 'Podcast & resources'], ['video-library-1.html', 'Video library'],
    ['news.html', 'News & future events'], ['newsletters.html', 'Newsletters'],
    ['blog.html', 'Blog'], ['training.html', 'Training'],
    ['join-our-team.html', 'Join our team / volunteer'],
    ['bereavement-supporters.html', 'Bereavement supporters'],
    ['you-can-donate-here-1.html', 'Donate'], ['our-donors.html', 'Our donors'],
    ['about-us-1.html', 'About us'], ['background.html', 'Background'],
    ['trustees.html', 'Trustees'], ['our-employees-1.html', 'Our employees'],
    ['membership.html', 'Membership'], ['membership-1.html', 'Membership forms'],
    ['testimonials-1.html', 'Testimonials'], ['annual-report.html', 'Annual report'],
    ['safeguarding-policies.html', 'Safeguarding policies'],
    ['policies-gdpr-and-api.html', 'Policies, GDPR & API'],
    ['downloads-gdpr.html', 'Downloads'], ['privacy-policy.html', 'Privacy policy'],
    ['advanced-personal-info.html', 'Advance Personal Information / My Last Wishes'],
    ['bereavement-feedback-1.html', 'Bereavement feedback'],
    ['bereavement-care-book-1.html', 'Bereavement Care book'],
    ['search.html', 'Search']
  ];
  function status(msg, ok) {
    ['status', 'statusHome'].forEach(function (id) {
      var s = $(id); if (s) { s.textContent = msg; s.className = 'status ' + (ok ? 'ok' : 'bad'); }
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function unb64(str) { return decodeURIComponent(escape(atob(str.replace(/\n/g, '')))); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* Pictures just published: the commit lands at once, but the live
     website (GitHub Pages) can take a minute or so to serve the new
     file, so pointing the preview straight at its published address
     shows a broken image until then. Keep the local copy we uploaded
     in the preview instead, and poll the published address (cache-
     busted, so a cached "not found" cannot stick) until it loads.
     Only the preview copy is substituted: state.live/state.draft, the
     autosaved draft and anything published keep the real path, never
     the picture data. */
  var pendingPictures = {}; // published path -> { dataUrl, alt }
  function previewContent(content) {
    if (!content || !Object.keys(pendingPictures).length) return content;
    var copy = clone(content);
    Object.keys(copy.media || {}).forEach(function (slot) {
      var m = copy.media[slot];
      if (m && pendingPictures[m.src]) m.src = pendingPictures[m.src].dataUrl;
    });
    return copy;
  }
  function watchPublishedPicture(path) {
    var tries = 0;
    (function attempt() {
      if (!pendingPictures[path]) return;
      var probe = new Image();
      probe.onload = function () {
        delete pendingPictures[path];
        syncMediaPreview();
        preview(showingAfter);
        uploadStatus('Published — the new picture is now on the live website.', true);
        status('New picture is live. Undo the last change reverses it.', true);
      };
      probe.onerror = function () {
        tries++;
        if (tries >= 60) { // ~5 minutes; preview keeps the local copy
          uploadStatus('Published. It is taking longer than usual to appear ' +
            'on the live website — the preview still shows your picture, so ' +
            'please check the live site again in a few minutes.', true);
          return;
        }
        setTimeout(attempt, 5000);
      };
      probe.src = '../' + path + '?bcs-publish-check=' + Date.now();
    })();
  }

  /* ---------- confirmation modal (plain English, no surprises) ---------- */
  var modalResolve = null;
  function confirmBox(title, bodyHtml, okLabel) {
    return new Promise(function (resolve) {
      modalResolve = resolve;
      $('modalTitle').textContent = title;
      $('modalBody').innerHTML = bodyHtml;
      $('modalOk').textContent = okLabel || 'Yes, go ahead';
      $('modal').hidden = false;
      $('modalOk').focus();
    });
  }
  function closeModal(v) { $('modal').hidden = true; if (modalResolve) modalResolve(v); modalResolve = null; }
  $('modalOk').onclick = function () { closeModal(true); };
  $('modalCancel').onclick = function () { closeModal(false); };
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) closeModal(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('modal').hidden) closeModal(false);
  });

  /* ---------- sign-in (unchanged security model) ---------- */
  function decodeJwt(t) {
    try { return JSON.parse(unb64(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); }
    catch (e) { return null; }
  }
  function validToken(t) {
    if (!t) return null;
    var c = decodeJwt(t);
    if (!c || !c.email) return null;
    if (c.exp && c.exp * 1000 < Date.now() + 30000) return null;
    if (cfg.allowlist.indexOf(c.email.toLowerCase()) === -1) return null;
    return c;
  }
  function currentIdToken() {
    if (validToken(state.idToken)) return state.idToken;
    var stored = null;
    try { stored = sessionStorage.getItem('bcs-id-token'); } catch (e) {}
    var claims = validToken(stored);
    if (claims) { state.idToken = stored; state.user = claims.email; return stored; }
    state.idToken = null;
    try { sessionStorage.removeItem('bcs-id-token'); } catch (e) {}
    return null;
  }
  function brokerPublish(path, content, message) {
    var token = currentIdToken();
    if (!token) return Promise.reject(new Error('Sign in with Google first (your sign-in may have expired).'));
    var url = cfg.brokerUrl.replace(/\/+$/, '');
    if (!/\/publish$/.test(url)) url += '/publish';
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ idToken: token, path: path, content: content, message: message })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error ||
          'Sorry, that did not publish. Please sign in again and try once more.');
        return j;
      });
    });
  }
  function brokerUploadPicture(payload) {
    var token = currentIdToken();
    if (!token) return Promise.reject(new Error('Sign in with Google first (your sign-in may have expired).'));
    var url = cfg.brokerUrl.replace(/\/+$/, '').replace(/\/publish$/, '');
    return fetch(url + '/upload-picture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error ||
          'Sorry, that picture did not upload. Please sign in again and try once more.');
        return j;
      });
    });
  }
  /* Shrink + re-encode a chosen picture in the browser before upload:
     max 1600px, JPEG unless it has transparency (then PNG). Re-encoding
     also strips EXIF/GPS metadata from phone photos. The worker still
     re-validates type (magic bytes), size and dimensions server-side;
     this step is for speed, privacy and sensible file sizes. */
  function preparePicture(file) {
    if (!file) return Promise.reject(new Error('Choose a picture first.'));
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
          var type = hasAlpha ? 'image/png' : 'image/jpeg';
          canvas.toBlob(function (blob) {
            URL.revokeObjectURL(url);
            if (!blob) { reject(new Error('That picture could not be read.')); return; }
            var reader = new FileReader();
            reader.onload = function () {
              resolve({ dataBase64: String(reader.result).split(',')[1],
                dataUrl: String(reader.result), width: w, height: h,
                bytes: blob.size });
            };
            reader.onerror = function () { reject(new Error('That picture could not be read.')); };
            reader.readAsDataURL(blob);
          }, type, 0.87);
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('That picture could not be read. Please try another.'));
      };
      img.src = url;
    });
  }
  function onGoogle(resp) {
    var claims = decodeJwt(resp.credential);
    if (!claims || !claims.email) { $('gateError').textContent = 'Sign-in failed. Please try again.'; return; }
    if (cfg.allowlist.indexOf(claims.email.toLowerCase()) === -1) {
      $('gateError').textContent = claims.email + ' is not authorised to edit this website.';
      return;
    }
    state.user = claims.email; state.idToken = resp.credential;
    try { sessionStorage.setItem('bcs-id-token', resp.credential); } catch (e) {}
    enter();
  }
  function enter() {
    $('gate').hidden = true; $('app').hidden = false; $('signOut').hidden = false;
    var first = state.user === 'davescott121@gmail.com' ? 'Dave'
      : state.user === 'jlscott.uk@gmail.com' ? 'Jon' : '';
    $('who').textContent = state.user ? 'Signed in as ' + state.user : '';
    if (first) $('greeting').textContent = 'Hello ' + first;
    showView('home');
    renderPageFinder();
    renderHelp();
    load();
  }
  window.addEventListener('load', function () {
    if (currentIdToken()) { enter(); return; }
    if (cfg.googleClientId && window.google && google.accounts) {
      google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: onGoogle });
      google.accounts.id.renderButton($('gsi'), { theme: 'outline', size: 'large', text: 'signin_with' });
    } else {
      $('gateNote').textContent = 'Sign-in is not available just now. Please try again in a few minutes.';
    }
  });

  /* ---------- views ---------- */
  function showView(name) {
    $('home').hidden = name !== 'home';
    $('workspace').hidden = name !== 'workspace';
    window.scrollTo(0, 0);
    if (name === 'workspace') preview(true);
  }
  function showTab(name) {
    ['everyday', 'advanced', 'help'].forEach(function (t) {
      $(t + 'Pane').hidden = t !== name;
      $('tab' + t.charAt(0).toUpperCase() + t.slice(1)).className = t === name ? 'on' : '';
    });
    preview(true);
  }

  /* ---------- load + autosaved draft ---------- */
  function gh(path, fresh) {
    return fetch('https://api.github.com/repos/' + cfg.repo + path,
      { headers: { 'Accept': 'application/vnd.github+json' },
        cache: fresh ? 'no-store' : 'default' })
      .then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok) throw new Error(j.message || ('GitHub error ' + r.status));
          return j;
        });
      });
  }
  function savedDraft() {
    try { return JSON.parse(localStorage.getItem('bcs-cms-draft') || 'null'); } catch (e) { return null; }
  }
  var saveTimer = null;
  function autosave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        if (diffList().length) {
          localStorage.setItem('bcs-cms-draft', JSON.stringify(
            { content: state.draft, savedAt: new Date().toISOString() }));
        } else localStorage.removeItem('bcs-cms-draft');
      } catch (e) {}
      updateDraftState();
    }, 300);
  }
  function changed() { autosave(); preview(true); }
  function load(expectSha) {
    gh('/contents/' + cfg.contentPath + '?ref=' + cfg.branch)
      .then(function (f) { return { sha: f.sha, content: JSON.parse(unb64(f.content)) }; })
      .catch(function () {
        // Fall back to the copy served with the site itself.
        return fetch('../' + cfg.contentPath, { cache: 'no-cache' })
          .then(function (r) { return r.json(); })
          .then(function (content) { return { sha: null, content: content }; });
      })
      .then(function (loaded) {
      state.sha = loaded.sha;
      state.live = loaded.content;
      var saved = savedDraft();
      if (saved && saved.content &&
          JSON.stringify(saved.content) !== JSON.stringify(state.live)) {
        state.draft = saved.content;
        $('draftBanner').hidden = false;
        $('draftBannerText').textContent = 'Saved ' +
          new Date(saved.savedAt).toLocaleString('en-GB',
            { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) +
          '. The live website has not changed yet.';
      } else {
        state.draft = clone(state.live);
        $('draftBanner').hidden = true;
      }
      ensureShape(state.draft); ensureShape(state.live);
      render(); renderAdvanced(); preview(true); history(expectSha); updateDraftState();
    }).catch(function () {
      status('Sorry, the current website words could not load. Please refresh the page.', false);
    });
  }
  function ensureShape(c) {
    c.announcement = c.announcement || { text: '', enabled: true };
    c.seasonal = c.seasonal || { title: '', text: '', start: '', end: '', enabled: false };
    c.hours = c.hours || { label: '', note: '' };
    c.contact = c.contact || { phone: '', email: '', address: '' };
    ['groups', 'events', 'training', 'trustees', 'downloads', 'sections',
     'navOrder', 'footerOrder'].forEach(function (k) { if (!Array.isArray(c[k])) c[k] = c[k] || []; });
    c.longText = c.longText || { about: '' };
    c.seo = c.seo || {}; c.forms = c.forms || {}; c.media = c.media || {};
  }

  /* ---------- plain-English diff ---------- */
  var LABELS = {
    'announcement.text': 'Announcement bar words',
    'announcement.enabled': 'Announcement bar on/off',
    'seasonal.title': 'Seasonal message title', 'seasonal.text': 'Seasonal message words',
    'seasonal.start': 'Seasonal message start date', 'seasonal.end': 'Seasonal message end date',
    'seasonal.enabled': 'Seasonal message on/off',
    'hours.label': 'Opening hours', 'hours.note': 'Opening hours note',
    'contact.phone': 'Phone number', 'contact.email': 'Email address',
    'contact.address': 'Address', 'longText.about': 'Short About text',
    groups: 'Drop-in groups list', events: 'Events list', training: 'Training list',
    trustees: 'Trustees list', downloads: 'Downloads list',
    sections: 'Homepage sections', navOrder: 'Top menu order',
    footerOrder: 'Footer link order', seo: 'Page titles/descriptions for Google',
    forms: 'Form wording', media: 'Main pictures', inline: 'Pencil edits on pages'
  };
  function diffList() {
    if (!state.live || !state.draft) return [];
    var out = [];
    Object.keys(LABELS).forEach(function (key) {
      var get = function (o) {
        return key.split('.').reduce(function (x, k) { return x && x[k]; }, o);
      };
      if (JSON.stringify(get(state.live)) !== JSON.stringify(get(state.draft))) out.push(LABELS[key]);
    });
    return out;
  }
  function updateDraftState() {
    var d = diffList();
    var el = $('draftState');
    if (el) el.textContent = d.length
      ? 'You have unpublished changes: ' + d.join(', ') + '. Saved on this device.'
      : 'No unpublished changes.';
    var pub = $('publish'); if (pub) pub.disabled = !d.length;
  }

  /* ---------- everyday form ---------- */
  function field(label, path, opts) {
    opts = opts || {};
    var val = path.split('.').reduce(function (o, k) { return o && o[k]; }, state.draft);
    var id = 'f-' + path.replace(/\./g, '-');
    if (opts.check) return '<label><input type="checkbox" id="' + id + '" data-path="' + path +
      '" ' + (val ? 'checked' : '') + ' style="width:auto;min-height:24px"> ' + label + '</label>';
    var input = opts.area
      ? '<textarea id="' + id + '" data-path="' + path + '">' + esc(val) + '</textarea>'
      : '<input id="' + id + '" data-path="' + path + '" type="' + (opts.type || 'text') +
        '" value="' + esc(val) + '">';
    return '<label for="' + id + '">' + label + '</label>' + input;
  }
  function listEditor(key, title, why, fields) {
    var items = state.draft[key] || [];
    var html = '<fieldset><legend>' + title + '</legend><p class="why">' + why + '</p>';
    items.forEach(function (it, i) {
      html += '<div class="item">';
      fields.forEach(function (f) {
        html += '<label>' + f[1] + '</label><input data-list="' + key + '" data-i="' + i +
          '" data-k="' + f[0] + '" value="' + esc(it[f[0]]) + '">';
      });
      html += '<p class="row"><button type="button" data-remove="' + key + ':' + i +
        '">Remove this one…</button></p></div>';
    });
    html += '<button type="button" data-add="' + key + '">Add ' +
      title.toLowerCase().replace(/s$/, '') + '</button></fieldset>';
    return html;
  }
  function render() {
    $('form').innerHTML =
      '<fieldset><legend>Announcement bar</legend><p class="why">The strip at the very top of every page.</p>' +
        field('Show announcement', 'announcement.enabled', { check: true }) +
        field('Announcement words', 'announcement.text', { area: true }) + '</fieldset>' +
      '<fieldset><legend>Christmas / seasonal information</legend>' +
        '<p class="why">Shown instead of the announcement bar between its dates — for Christmas opening times and the seasonal recording.</p>' +
        field('Show during its dates', 'seasonal.enabled', { check: true }) +
        field('Title', 'seasonal.title') +
        field('Words', 'seasonal.text', { area: true }) +
        field('Starts', 'seasonal.start', { type: 'date' }) +
        field('Ends', 'seasonal.end', { type: 'date' }) +
        '<p class="note" id="seasonalNote"></p></fieldset>' +
      '<fieldset><legend>Opening hours</legend><p class="why">Used wherever the site states office hours.</p>' +
        field('Hours', 'hours.label') + field('Note', 'hours.note') + '</fieldset>' +
      '<fieldset><legend>Contact details</legend><p class="why">Phone, email and address used across the site. Change the phone number here and it updates everywhere it is marked as the office number.</p>' +
        field('Phone', 'contact.phone') + field('Email', 'contact.email') +
        field('Address', 'contact.address') + '</fieldset>' +
      listEditor('groups', 'Groups', 'Drop-in groups shown in the group finder.',
        [['name', 'Group name'], ['when', 'When'], ['where', 'Where'], ['description', 'Description']]) +
      listEditor('events', 'Events', 'Future events shown on the site.',
        [['name', 'Event name'], ['when', 'When'], ['where', 'Where'], ['description', 'Description']]) +
      listEditor('training', 'Training courses', 'Training courses shown on the site.',
        [['name', 'Course name'], ['when', 'When'], ['where', 'Where'], ['description', 'Description']]) +
      listEditor('trustees', 'Trustees', 'Trustee names and roles.',
        [['name', 'Name'], ['role', 'Role']]);
    $('aboutText').value = (state.draft.longText || {}).about || '';
    bind();
  }
  function setPath(path, val) {
    var parts = path.split('.'), o = state.draft;
    for (var i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    o[parts[parts.length - 1]] = val;
  }
  function bind() {
    document.querySelectorAll('[data-path]').forEach(function (el) {
      el.oninput = el.onchange = function () {
        setPath(el.dataset.path, el.type === 'checkbox' ? el.checked : el.value);
        changed();
      };
    });
    document.querySelectorAll('[data-list]').forEach(function (el) {
      el.oninput = function () {
        state.draft[el.dataset.list][+el.dataset.i][el.dataset.k] = el.value;
        changed();
      };
    });
    document.querySelectorAll('[data-add]').forEach(function (el) {
      el.onclick = function () {
        state.draft[el.dataset.add].push({ name: '', when: '', where: '', description: '', role: '' });
        render(); changed();
      };
    });
    document.querySelectorAll('[data-remove]').forEach(function (el) {
      el.onclick = function () {
        var p = el.dataset.remove.split(':');
        var item = state.draft[p[0]][+p[1]];
        confirmBox('Remove this one?',
          '<p>“' + esc(item.name || 'This entry') + '” will be removed from your draft. ' +
          'Nothing changes live until you publish, and Discard draft brings it back.</p>',
          'Remove it').then(function (yes) {
            if (!yes) return;
            state.draft[p[0]].splice(+p[1], 1);
            render(); changed();
          });
      };
    });
    $('aboutText').oninput = function () { state.draft.longText.about = this.value; changed(); };
  }

  /* ---------- advanced ---------- */
  function orderEditor(elId, key, defaults) {
    var box = $(elId);
    var order = (state.draft[key] && state.draft[key].length) ? state.draft[key] : defaults.slice();
    // Do not write defaults into the draft: untouched order = no change.
    box.innerHTML = order.map(function (label, i) {
      return '<div class="secRow"><span>' + esc(label) + '</span>' +
        '<button type="button" data-ord="' + key + ':' + i + ':-1" aria-label="Move ' + esc(label) + ' up">↑</button>' +
        '<button type="button" data-ord="' + key + ':' + i + ':1" aria-label="Move ' + esc(label) + ' down">↓</button></div>';
    }).join('');
    box.querySelectorAll('[data-ord]').forEach(function (b) {
      b.onclick = function () {
        var p = b.dataset.ord.split(':'), i = +p[1], j = i + (+p[2]);
        if (!state.draft[p[0]] || !state.draft[p[0]].length) state.draft[p[0]] = order.slice();
        var arr = state.draft[p[0]];
        if (j < 0 || j >= arr.length) return;
        var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        renderAdvanced(); changed();
      };
    });
  }
  function renderSections() {
    $('sections').innerHTML = (state.draft.sections || []).map(function (s, i) {
      return '<div class="secRow"><span>' + esc(s.label) + '</span>' +
        '<label style="margin:0"><input type="checkbox" data-sec-vis="' + i + '" ' +
        (s.visible === false ? '' : 'checked') + ' style="width:auto;min-height:24px"> Show</label>' +
        '<button type="button" data-sec-up="' + i + '" aria-label="Move section up">↑</button>' +
        '<button type="button" data-sec-down="' + i + '" aria-label="Move section down">↓</button></div>';
    }).join('');
    document.querySelectorAll('[data-sec-vis]').forEach(function (el) {
      el.onchange = function () { state.draft.sections[+el.dataset.secVis].visible = el.checked; changed(); };
    });
    [['data-sec-up', -1], ['data-sec-down', 1]].forEach(function (pair) {
      document.querySelectorAll('[' + pair[0] + ']').forEach(function (el) {
        el.onclick = function () {
          var i = +el.getAttribute(pair[0]), j = i + pair[1], arr = state.draft.sections;
          if (j < 0 || j >= arr.length) return;
          var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
          renderSections(); changed();
        };
      });
    });
  }
  function renderDownloads() {
    var box = $('downloadsEditor');
    box.innerHTML = (state.draft.downloads || []).map(function (d, i) {
      return '<div class="item"><label>Label people see</label>' +
        '<input data-dl-label="' + i + '" value="' + esc(d.label) + '">' +
        '<label>Document web address</label>' +
        '<input data-dl-url="' + i + '" value="' + esc(d.url) + '">' +
        '<p class="row"><button type="button" data-dl-remove="' + i + '">Remove…</button></p></div>';
    }).join('') || '<p class="note">No downloads in the list yet.</p>';
    box.querySelectorAll('[data-dl-label]').forEach(function (el) {
      el.oninput = function () { state.draft.downloads[+el.dataset.dlLabel].label = el.value; changed(); };
    });
    box.querySelectorAll('[data-dl-url]').forEach(function (el) {
      el.oninput = function () { state.draft.downloads[+el.dataset.dlUrl].url = el.value; changed(); };
    });
    box.querySelectorAll('[data-dl-remove]').forEach(function (el) {
      el.onclick = function () {
        confirmBox('Remove this download?', '<p>It will be removed from your draft only.</p>', 'Remove it')
          .then(function (yes) {
            if (!yes) return;
            state.draft.downloads.splice(+el.dataset.dlRemove, 1);
            renderDownloads(); changed();
          });
      };
    });
  }
  function renderAdvanced() {
    if (!state.draft) return;
    var seoSel = $('seoPage');
    if (!seoSel.options.length) {
      seoSel.innerHTML = PAGES.map(function (p) {
        return '<option value="' + p[0] + '">' + esc(p[1]) + '</option>';
      }).join('');
    }
    syncSeo(); syncFormWording(); renderDownloads(); renderSections();
    orderEditor('navOrder', 'navOrder',
      ['HOME', 'GET HELP', 'ABOUT US', 'GET INVOLVED', 'PODCAST & RESOURCES', 'SEARCH']);
    orderEditor('footerOrder', 'footerOrder',
      ['HOME', 'ADVANCED PERSONAL INFO', 'PRIVACY POLICY', 'PLEASE SUPPORT US', 'FAQS',
       'BEREAVEMENT FEEDBACK', "'REMEMBERED' PODCASTS"]);
    loadMediaList();
  }
  function syncSeo() {
    var page = $('seoPage').value || 'index.html';
    var seo = (state.draft.seo || {})[page] || {};
    $('seoTitle').value = seo.title || '';
    $('seoDesc').value = seo.description || '';
    $('seoPreview').innerHTML = 'Google may show: <strong>' +
      esc(seo.title || '(page title as now)') + '</strong><br>' +
      esc(seo.description || '(description as now)');
  }
  function syncFormWording() {
    var key = $('formKey').value;
    var f = (state.draft.forms || {})[key] || {};
    $('formHeading').value = f.heading || '';
    $('formIntro').value = f.intro || '';
    $('formButton').value = f.button || '';
  }
  var mediaLoaded = false;
  function loadMediaList(selectPath) {
    if (mediaLoaded) return;
    mediaLoaded = true;
    gh('/git/trees/' + cfg.branch + '?recursive=1', true).then(function (t) {
      var imgs = (t.tree || []).filter(function (x) {
        return /^assets\/img\/.*\.(jpg|jpeg|png|webp)$/i.test(x.path);
      }).map(function (x) { return x.path; });
      $('mediaPick').innerHTML = imgs.map(function (p) {
        return '<option value="../' + esc(p) + '">' + esc(p.replace('assets/img/', '')) + '</option>';
      }).join('');
      if (selectPath) $('mediaPick').value = '../' + selectPath;
      syncMediaPreview();
    }).catch(function () {
      $('mediaPick').innerHTML = '<option value="">Pictures could not load — try refreshing</option>';
    });
  }
  var mediaPreviewRetry = null;
  function syncMediaPreview() {
    var v = $('mediaPick').value;
    var img = $('mediaPreview'), note = $('mediaPreviewNote');
    clearTimeout(mediaPreviewRetry);
    if (note) note.textContent = '';
    img.onload = img.onerror = null;
    if (!v) { img.removeAttribute('src'); img.alt = ''; img.hidden = true; return; }
    img.hidden = false;
    img.alt = 'Preview of ' + v.split('/').pop();
    var path = v.replace(/^\.\.\//, '');
    if (pendingPictures[path]) {
      img.src = pendingPictures[path].dataUrl;
      if (note) note.textContent =
        'Publishing — this picture will appear on the live website shortly.';
      return;
    }
    // A picture committed moments ago (e.g. via a pencil) may not be
    // served by the live site yet: hide the broken icon, say so, and
    // retry cache-busted for about a minute.
    var tries = 0;
    img.onerror = function () {
      if ($('mediaPick').value !== v) return;
      img.hidden = true;
      if (note) note.textContent = tries < 12
        ? 'Publishing — this picture will appear shortly…'
        : 'This picture could not load yet. Please try again in a minute.';
      if (tries++ < 12) mediaPreviewRetry = setTimeout(function () {
        if ($('mediaPick').value === v)
          img.src = v + '?bcs-publish-check=' + Date.now();
      }, 5000);
    };
    img.onload = function () {
      img.hidden = false;
      if (note && $('mediaPick').value === v) note.textContent = '';
    };
    img.src = v;
  }

  /* ---------- help guides ---------- */
  var GUIDES = [
    ['Change the opening times', [
      'Tap Everyday changes.',
      'Find Opening hours and type the new hours.',
      'Check the preview on the right (or below on a phone).',
      'Press Publish changes and confirm. Done — and Undo the last change reverses it.']],
    ['Add an event', [
      'Tap Everyday changes and find Events.',
      'Tap Add event, then fill in the name, when, where and a short description.',
      'Preview, then Publish changes.']],
    ['Update a drop-in group', [
      'Tap Everyday changes and find Groups.',
      'Edit the group’s when/where words, or Add group for a new one.',
      'Preview, then Publish changes. If dates are uncertain, say “call to confirm” rather than guessing.']],
    ['Change a photo', [
      'Easiest: Edit the website in place, tap the pencil on the photo, then either upload a new picture from your phone or computer (describe it, check the preview, tap Upload and publish) or type a picture address that is already on the website.',
      'For the homepage main, Listen or Donate picture: Advanced → Change a picture. Pick from pictures already on the website and tap Use this picture, or upload a new one there.',
      'Uploaded pictures are shrunk for the website and location information hidden in phone photos is removed. Preview on phone and desktop before publishing; Undo the last change reverses a published picture.']],
    ['Turn the seasonal (Christmas) message on or off', [
      'Tap Everyday changes and find Christmas / seasonal information.',
      'Tick or untick “Show during its dates”, and check the start and end dates.',
      'While it is in its dates it replaces the announcement bar. Preview, then Publish.']],
    ['Fix a phone number everywhere', [
      'Tap Everyday changes and find Contact details.',
      'Correct the Phone number once — it updates everywhere marked as the office number.',
      'If an old number still shows somewhere, tap its pencil in Edit in place and correct that one too.',
      'Preview, then Publish.']],
    ['Undo a mistake', [
      'On the editor home page, tap Undo the last change and confirm.',
      'For an older version: Advanced → Backup & restore → Earlier versions → Load into draft, preview it, then Publish.',
      'Unpublished changes can simply be thrown away with Discard draft.']]
  ];
  function renderHelp() {
    $('helpPane').innerHTML = '<p class="note">Short guides for common jobs. ' +
      'Nothing changes live until you press Publish, and every publish can be undone.</p>' +
      GUIDES.map(function (g) {
        return '<details class="help"><summary>How do I ' +
          esc(g[0].charAt(0).toLowerCase() + g[0].slice(1)) + '?</summary><ol>' +
          g[1].map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') +
          '</ol></details>';
      }).join('');
  }

  /* ---------- find a page / recent pages ---------- */
  function recentPages() {
    try { return JSON.parse(localStorage.getItem('bcs-cms-recent') || '[]'); } catch (e) { return []; }
  }
  function renderPageFinder() {
    var q = ($('pageSearch').value || '').toLowerCase();
    var hits = PAGES.filter(function (p) {
      return !q || p[1].toLowerCase().indexOf(q) > -1 || p[0].indexOf(q) > -1;
    }).slice(0, q ? 12 : 6);
    $('pageList').innerHTML = hits.map(function (p) {
      return '<li><a href="../' + p[0] + '?edit=1&amp;design=original" data-recent="' +
        p[0] + '">✏️ ' + esc(p[1]) + '</a></li>';
    }).join('') || '<li class="note">No page matches that — try “training”, “groups” or “contact”.</li>';
    var rec = recentPages().filter(function (r) {
      return PAGES.some(function (p) { return p[0] === r; });
    });
    $('recentPages').innerHTML = rec.length
      ? '<p class="note" style="margin-top:14px">Recently edited:</p><ul class="pageList">' +
        rec.map(function (r) {
          var p = PAGES.filter(function (x) { return x[0] === r; })[0];
          return '<li><a href="../' + p[0] + '?edit=1&amp;design=original" data-recent="' +
            p[0] + '">✏️ ' + esc(p[1]) + '</a></li>';
        }).join('') + '</ul>'
      : '';
    document.querySelectorAll('[data-recent]').forEach(function (a) {
      a.addEventListener('click', function () {
        var list = [a.dataset.recent].concat(
          recentPages().filter(function (r) { return r !== a.dataset.recent; })).slice(0, 5);
        try { localStorage.setItem('bcs-cms-recent', JSON.stringify(list)); } catch (e) {}
      });
    });
  }
  $('pageSearch').addEventListener('input', renderPageFinder);

  /* ---------- preview ---------- */
  var showingAfter = true, previewDesign = 'original';
  function seasonalActive(c) {
    if (!c || !c.seasonal || !c.seasonal.enabled) return false;
    var t = new Date().toISOString().slice(0, 10);
    return (!c.seasonal.start || t >= c.seasonal.start) &&
           (!c.seasonal.end || t <= c.seasonal.end);
  }
  function previewSrc() {
    var page = ($('previewPage').value || 'index.html');
    return '../' + page + '?design=' + previewDesign;
  }
  function preview(after) {
    if (!state.draft) return;
    showingAfter = after;
    var c = after ? state.draft : state.live;
    var note = $('seasonalNote');
    if (note) note.textContent = seasonalActive(c)
      ? 'Seasonal message is in its dates, so it overrides the announcement bar in the preview and on the live site.'
      : 'Outside its dates, so the announcement bar shows instead.';
    $('previewNote').textContent = (seasonalActive(c)
      ? 'Preview: seasonal message overriding announcement bar. Changed areas outlined in yellow.'
      : 'Changed areas are outlined in yellow.') +
      (Object.keys(pendingPictures).length
        ? ' Publishing: the new picture will appear on the live website shortly — the preview already shows it.'
        : '');
    $('showAfter').className = after ? 'on' : '';
    $('showBefore').className = after ? '' : 'on';
    var frame = $('preview');
    var send = function () {
      if (frame.contentWindow) frame.contentWindow.postMessage(
        { type: 'bcs-cms-preview',
          content: previewContent(after ? state.draft : state.live) }, '*');
    };
    if (frame.dataset.src !== previewSrc()) {
      frame.dataset.src = previewSrc();
      frame.src = previewSrc();
      frame.onload = send;
    } else send();
  }
  function initPreviewBar() {
    $('previewPage').innerHTML = PAGES.map(function (p) {
      return '<option value="' + p[0] + '">' + esc(p[1]) + '</option>';
    }).join('');
    $('previewPage').onchange = function () { preview(showingAfter); };
    $('designOriginal').onclick = function () {
      previewDesign = 'original';
      $('designOriginal').className = 'on'; $('designPossible').className = '';
      preview(showingAfter);
    };
    $('designPossible').onclick = function () {
      previewDesign = 'possible';
      $('designPossible').className = 'on'; $('designOriginal').className = '';
      preview(showingAfter);
    };
    $('widthPhone').onclick = function () {
      $('preview').classList.add('phone');
      $('widthPhone').className = 'on'; $('widthDesktop').className = '';
    };
    $('widthDesktop').onclick = function () {
      $('preview').classList.remove('phone');
      $('widthDesktop').className = 'on'; $('widthPhone').className = '';
    };
    $('showAfter').onclick = function () { preview(true); };
    $('showBefore').onclick = function () { preview(false); };
  }
  initPreviewBar();

  /* ---------- publish / undo / history / restore ---------- */
  function publishContent(content, message) {
    return brokerPublish(cfg.contentPath, JSON.stringify(content, null, 2) + '\n', message);
  }
  $('publish').onclick = function () {
    var d = diffList();
    if (!d.length) { status('Nothing to publish — no changes yet.', true); return; }
    confirmBox('Publish these changes?',
      '<p>Visitors will see these changes within a minute or two:</p><ul>' +
      d.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') +
      '</ul><p>You can undo this afterwards with “Undo the last change”.</p>',
      'Publish now').then(function (yes) {
        if (!yes) return;
        status('Publishing…', true);
        publishContent(state.draft, 'CMS publish by ' + (state.user || 'editor'))
          .then(function (j) {
            state.live = clone(state.draft);
            try { localStorage.removeItem('bcs-cms-draft'); } catch (e) {}
            $('draftBanner').hidden = true;
            status('Published. The live website updates within a minute or two.', true);
            updateDraftState(); history(j && j.commit);
          })
          .catch(function (e) { status(e.message, false); });
      });
  };
  function discardDraft() {
    confirmBox('Throw away unpublished changes?',
      '<p>Your draft will be replaced with the live website words. ' +
      'The live website itself will not change.</p>', 'Throw them away')
      .then(function (yes) {
        if (!yes) return;
        state.draft = clone(state.live);
        try { localStorage.removeItem('bcs-cms-draft'); } catch (e) {}
        $('draftBanner').hidden = true;
        render(); renderAdvanced(); preview(true); updateDraftState();
        status('Draft thrown away. You are back to the live words.', true);
      });
  }
  $('discardDraft').onclick = discardDraft;
  $('discardDraftHome').onclick = discardDraft;
  $('resumeDraft').onclick = function () { showView('workspace'); showTab('everyday'); };
  function history(expectSha, attempt) {
    attempt = attempt || 0;
    gh('/commits?path=' + cfg.contentPath + '&per_page=10', true).then(function (list) {
      // GitHub's commit list can lag a publish by a few seconds; keep
      // asking (briefly) rather than showing a stale Recent changes.
      var fresh = !expectSha || list.some(function (c) { return c.sha === expectSha; });
      var row = function (c, withRestore) {
        var m = c.commit.message;
        var what = /undo/i.test(m) ? 'Last change undone'
          : /picture upload/i.test(m) ? 'Picture published'
          : /inline/i.test(m) ? 'Edited on the page' : 'Changes published';
        var who = /davescott/i.test(m) ? ' by Dave' : /jlscott/i.test(m) ? ' by Jon' : '';
        var when = new Date(c.commit.author.date).toLocaleString('en-GB',
          { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
        return '<div class="histRow"><span>' + what + who +
          ' <span class="note">' + esc(when) + '</span></span>' +
          (withRestore ? '<button type="button" data-restore="' + c.sha +
            '">Load into draft…</button>' : '') + '</div>';
      };
      var publishing = fresh ? ''
        : '<div class="histRow"><span>Publishing… ' +
          '<span class="note">this list will update in a few seconds</span></span></div>';
      $('history').innerHTML = publishing +
        (list.slice(0, 5).map(function (c) { return row(c, false); }).join('') ||
        '<p class="note">No changes yet.</p>');
      if (!fresh && attempt < 10)
        setTimeout(function () { history(expectSha, attempt + 1); }, 4000);
      $('historyAdvanced').innerHTML = list.map(function (c) { return row(c, true); }).join('') ||
        '<p class="note">No earlier versions yet.</p>';
      document.querySelectorAll('[data-restore]').forEach(function (b) {
        b.onclick = function () {
          confirmBox('Load this earlier version into your draft?',
            '<p>Your current draft will be replaced so you can preview the earlier words. ' +
            'Nothing goes live until you press Publish.</p>', 'Load it')
            .then(function (yes) {
              if (!yes) return;
              gh('/contents/' + cfg.contentPath + '?ref=' + b.dataset.restore)
                .then(function (f) {
                  state.draft = JSON.parse(unb64(f.content));
                  ensureShape(state.draft);
                  render(); renderAdvanced(); changed();
                  status('Earlier version loaded into your draft. Preview it, then Publish if you want it live.', true);
                })
                .catch(function () { status('Sorry, that version could not load.', false); });
            });
        };
      });
    }).catch(function () {});
  }
  $('undo').onclick = function () {
    confirmBox('Undo the last change?',
      '<p>The website words will go back to how they were before the last publish. ' +
      'This itself can be undone by publishing again.</p>', 'Undo it')
      .then(function (yes) {
        if (!yes) return;
        status('Finding previous version…', true);
        gh('/commits?path=' + cfg.contentPath + '&per_page=2').then(function (list) {
          if (list.length < 2) throw new Error('No earlier version to undo to.');
          return gh('/contents/' + cfg.contentPath + '?ref=' + list[1].sha);
        }).then(function (f) {
          var prev = JSON.parse(unb64(f.content));
          return publishContent(prev, 'CMS undo by ' + (state.user || 'editor'));
        }).then(function (j) {
          status('Undone. The previous version is live again shortly.', true);
          load(j && j.commit);
        }).catch(function (e) { status(e.message, false); });
      });
  };

  /* ---------- advanced wiring ---------- */
  $('seoPage').onchange = syncSeo;
  ['seoTitle', 'seoDesc'].forEach(function (id) {
    $(id).addEventListener('input', function () {
      var page = $('seoPage').value;
      state.draft.seo[page] = { title: $('seoTitle').value, description: $('seoDesc').value };
      syncSeoPreviewOnly(); changed();
    });
  });
  function syncSeoPreviewOnly() {
    $('seoPreview').innerHTML = 'Google may show: <strong>' +
      esc($('seoTitle').value || '(page title as now)') + '</strong><br>' +
      esc($('seoDesc').value || '(description as now)');
  }
  $('formKey').onchange = syncFormWording;
  [['formHeading', 'heading'], ['formIntro', 'intro'], ['formButton', 'button']]
    .forEach(function (pair) {
      $(pair[0]).addEventListener('input', function () {
        var key = $('formKey').value;
        state.draft.forms[key] = state.draft.forms[key] || {};
        state.draft.forms[key][pair[1]] = $(pair[0]).value;
        changed();
      });
    });
  $('addDownload').onclick = function () {
    state.draft.downloads.push({ label: '', url: '' });
    renderDownloads(); changed();
  };
  $('mediaPick').onchange = syncMediaPreview;
  $('mediaApply').onclick = function () {
    var v = $('mediaPick').value;
    if (!v) { status('Choose a picture first.', false); return; }
    if ($('mediaAlt').value.trim().length < 3) {
      status('Please describe the picture first, for people who cannot see it.', false);
      $('mediaAlt').focus(); return;
    }
    state.draft.media[$('mediaSlot').value] = {
      src: v.replace(/^\.\.\//, ''), alt: $('mediaAlt').value.trim()
    };
    changed();
    status('Picture set in your draft. Check the preview, then Publish.', true);
  };
  $('mediaClear').onclick = function () {
    delete state.draft.media[$('mediaSlot').value];
    changed();
    status('Back to the original picture in your draft.', true);
  };

  /* ---------- upload a new picture (Advanced) ---------- */
  var uploadPrepared = null, uploadFileName = '';
  function uploadStatus(msg, ok) {
    var s = $('uploadStatus');
    s.textContent = msg; s.className = 'status ' + (ok ? 'ok' : 'bad');
  }
  function slotLabel() {
    var sel = $('mediaSlot');
    return sel.options[sel.selectedIndex].textContent;
  }
  $('uploadFile').addEventListener('change', function () {
    var file = $('uploadFile').files[0];
    uploadPrepared = null;
    $('uploadPreview').hidden = true;
    if (!file) return;
    uploadFileName = file.name;
    uploadStatus('Preparing picture…', true);
    preparePicture(file).then(function (p) {
      uploadPrepared = p;
      var img = $('uploadPreview');
      img.src = p.dataUrl;
      img.alt = 'Preview of the new picture';
      img.hidden = false;
      uploadStatus('Ready: ' + p.width + ' × ' + p.height + ' pixels, ' +
        Math.max(1, Math.round(p.bytes / 1024)) + ' KB. ' +
        'Describe it, preview it on the homepage, then upload.', true);
      if (!$('uploadAlt').value) $('uploadAlt').focus();
    }).catch(function (e) { uploadStatus(e.message, false); });
  });
  $('uploadPreviewBtn').onclick = function () {
    if (!uploadPrepared) { uploadStatus('Choose a picture first.', false); return; }
    // Preview in context without touching the saved draft: post a clone
    // whose picture slot points at the prepared image data.
    var cloneDraft = clone(state.draft);
    cloneDraft.media = cloneDraft.media || {};
    cloneDraft.media[$('mediaSlot').value] = {
      src: uploadPrepared.dataUrl, alt: $('uploadAlt').value.trim()
    };
    $('previewPage').value = 'index.html';
    preview(true);
    var frame = $('preview');
    setTimeout(function () {
      if (frame.contentWindow) frame.contentWindow.postMessage(
        { type: 'bcs-cms-preview', content: cloneDraft }, '*');
    }, 350);
    uploadStatus('Showing the new picture in the homepage preview. ' +
      'Nothing is live yet.', true);
  };
  $('uploadPublish').onclick = function () {
    if (!uploadPrepared) { uploadStatus('Choose a picture first.', false); return; }
    var alt = $('uploadAlt').value.trim();
    if (alt.length < 3) {
      uploadStatus('Please describe the picture first, for people who cannot see it.', false);
      $('uploadAlt').focus(); return;
    }
    var slot = $('mediaSlot').value;
    var prepared = uploadPrepared;
    confirmBox('Upload and publish this picture?',
      '<img src="' + prepared.dataUrl + '" alt="" ' +
      'style="max-width:100%;border-radius:12px">' +
      '<p>It will become the <strong>' + esc(slotLabel()) + '</strong>, ' +
      'described as “' + esc(alt) + '”, and visitors will see it within ' +
      'a minute or two. Other unpublished changes stay unpublished. ' +
      'You can reverse this with “Undo the last change”.</p>',
      'Upload and publish').then(function (yes) {
        if (!yes) return;
        uploadStatus('Uploading…', true);
        brokerUploadPicture({
          alt: alt, filename: uploadFileName,
          dataBase64: prepared.dataBase64,
          target: { type: 'media', slot: slot }
        }).then(function (j) {
          // The worker committed picture + reference against the live
          // words; mirror that slot in live and draft so no phantom
          // unpublished change appears, keeping other draft edits.
          state.live.media = state.live.media || {};
          state.draft.media = state.draft.media || {};
          state.live.media[slot] = { src: j.path, alt: j.alt };
          state.draft.media[slot] = { src: j.path, alt: j.alt };
          // Until the live site serves the new file, the preview keeps
          // showing the copy just uploaded (see pendingPictures).
          if (j.path && prepared.dataUrl)
            pendingPictures[j.path] = { dataUrl: prepared.dataUrl, alt: j.alt };
          mediaLoaded = false; loadMediaList(j.path);
          autosave(); preview(true); history(j.commit); updateDraftState();
          uploadStatus('Published — publishing now. The preview shows your ' +
            'new picture; it will appear on the live website within a ' +
            'minute or two.', true);
          status('New picture published. Undo the last change reverses it.', true);
          if (j.path) watchPublishedPicture(j.path);
        }).catch(function (e) { uploadStatus(e.message, false); });
      });
  };
  $('exportBackup').onclick = function () {
    var blob = new Blob([JSON.stringify(state.draft, null, 2) + '\n'],
      { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bereavement-care-website-backup-' +
      new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    status('Backup downloaded. Keep it somewhere safe.', true);
  };
  $('importBackup').addEventListener('change', function () {
    var file = $('importBackup').files[0];
    if (!file) return;
    file.text().then(function (text) {
      var data;
      try { data = JSON.parse(text); } catch (e) {
        status('That file is not a website backup we can read.', false); return;
      }
      if (!data || typeof data !== 'object' || !data.contact) {
        status('That file does not look like a Bereavement Care website backup.', false); return;
      }
      confirmBox('Load this backup into your draft?',
        '<p>Your current draft will be replaced so you can preview the backup words. ' +
        'Nothing goes live until you press Publish.</p>', 'Load backup')
        .then(function (yes) {
          if (!yes) return;
          state.draft = data; ensureShape(state.draft);
          render(); renderAdvanced(); changed();
          status('Backup loaded into your draft. Preview it, then Publish if you want it live.', true);
        });
    });
  });
  $('clearInline').onclick = function () {
    confirmBox('Remove all pencil edits?',
      '<p>Every change made with the yellow pencils will be removed from your draft. ' +
      'Nothing goes live until you publish, and publishing can be undone.</p>', 'Remove them')
      .then(function (yes) {
        if (!yes) return;
        state.draft.inline = {};
        changed();
        status('Pencil edits cleared in your draft.', true);
      });
  };
  $('resetSeasonal').onclick = function () {
    confirmBox('Switch off announcement and seasonal message?',
      '<p>Both will be switched off in your draft. Nothing goes live until you publish.</p>',
      'Switch them off').then(function (yes) {
        if (!yes) return;
        state.draft.announcement.enabled = false;
        state.draft.seasonal.enabled = false;
        render(); changed();
      });
  };
  $('resetSections').onclick = function () {
    confirmBox('Reset homepage sections?',
      '<p>The Possible homepage sections go back to showing, in their usual order, in your draft.</p>',
      'Reset them').then(function (yes) {
        if (!yes) return;
        state.draft.sections = [
          { id: 'px-journey', label: 'Start where you are (Possible)', visible: true },
          { id: 'px-contact', label: 'Ask for support (Possible)', visible: true }
        ];
        renderSections(); changed();
      });
  };

  /* ---------- new page ---------- */
  function slugify(t) {
    return t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  $('pageTitle').addEventListener('input', function () {
    var slug = slugify($('pageTitle').value.trim());
    $('pageSlugNote').textContent = slug
      ? 'Its web address will end with /' + slug + '.html' : '';
  });
  $('addPage').onclick = function () {
    var title = $('pageTitle').value.trim();
    if (!title) { status('Give the page a title first.', false); return; }
    var slug = slugify(title);
    confirmBox('Create this page?',
      '<p>“' + esc(title) + '” will be created at /' + esc(slug) + '.html and will be ' +
      'live within a minute or two. It will not be in the menu until Jon adds it.</p>',
      'Create page').then(function (yes) {
        if (!yes) return;
        var paras = $('pageBody').value.split('\n').filter(Boolean)
          .map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('\n');
        var desc = $('pageDesc').value.trim();
        var html = '<!DOCTYPE html>\n<html lang="en-GB"><head><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<title>' + esc(title) + ' | Bereavement Care</title>' +
          (desc ? '<meta name="description" content="' + esc(desc) + '">' : '') +
          '<link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="functional.css">' +
          '<script src="design.js"><\/script></head><body>' +
          '<div class="announce" id="announce"><a id="rotmsg" href="index.html">Free, confidential bereavement support</a>' +
          '<a href="tel:02084275720">Call 020 8427 5720</a></div>' +
          '<header><a class="logo" href="index.html"><img src="assets/img/logo.png" ' +
          'alt="Bereavement Care — Supporting you through grief and loss"></a></header>' +
          '<main style="max-width:820px;margin:40px auto;padding:0 20px">' +
          '<h1>' + esc(title) + '</h1>\n' + paras +
          '\n<p><a href="index.html">← Back to homepage</a></p></main>' +
          '<footer><p>Address: The Lodge, 64 Pinner Rd, Harrow HA1 4HZ</p>' +
          '<p>Email: <a href="mailto:Admin@bereavementcareandsupport.co.uk">' +
          'Admin@bereavementcareandsupport.co.uk</a></p>' +
          '<p>Call us on <a href="tel:02084275720">020 8427 5720</a></p></footer>' +
          '<script src="admin/config.js"><\/script><script src="content.js"><\/script>' +
          '<script src="functional.js"><\/script><script src="inline-edit.js"><\/script>' +
          '</body></html>\n';
        brokerPublish(slug + '.html', html, 'CMS new page: ' + title)
          .then(function () {
            status('Page created: ' + slug + '.html — live within a minute or two.', true);
          })
          .catch(function (e) { status(e.message, false); });
      });
  };

  /* ---------- navigation wiring ---------- */
  $('goEveryday').onclick = function () { showView('workspace'); showTab('everyday'); };
  $('goAdvanced').onclick = function () { showView('workspace'); showTab('advanced'); };
  $('goHelp').onclick = function () { showView('workspace'); showTab('help'); };
  $('backHome').onclick = function () { showView('home'); history(); };
  $('tabEveryday').onclick = function () { showTab('everyday'); };
  $('tabAdvanced').onclick = function () { showTab('advanced'); };
  $('tabHelp').onclick = function () { showTab('help'); };
  $('signOut').onclick = function () {
    try { sessionStorage.removeItem('bcs-id-token'); } catch (e) {}
    location.reload();
  };
})();

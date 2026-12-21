/* BCS CMS admin. Google sign-in + allowlist gate; structured editing;
   in-context before/after preview; publish = commit via broker or personal
   GitHub token; undo = republish previous content version.
   Security note: on static hosting the allowlist check here is only a gate
   for the UI. Real enforcement happens in cms-worker (verifies the Google
   ID token server-side) or by GitHub itself when a personal token is used. */
(function () {
  'use strict';
  var cfg = window.BCS_CMS_CONFIG || {};
  if (!cfg.brokerUrl) cfg.brokerUrl = 'https://bcs-cms.jlscott-uk.workers.dev';
  if (!cfg.allowlist) cfg.allowlist = ['davescott121@gmail.com','jlscott.uk@gmail.com'];
  cfg.repo = cfg.repo || 'frekland/bcs'; cfg.branch = cfg.branch || 'main'; cfg.contentPath = cfg.contentPath || 'content/site.json';
  var state = { user: null, idToken: null, live: null, draft: null, sha: null };
  var $ = function (id) { return document.getElementById(id); };
  function status(msg, ok) { ['status','statusHome'].forEach(function(id){ var s=$(id); if(s){ s.textContent=msg; s.className='status '+(ok?'ok':'bad'); } }); }
  function showView(name){ ['home','workspace'].forEach(function(v){ var el=$(v); if(el) el.hidden = v!==name; }); window.scrollTo(0,0); if(name==='workspace') preview(true); }
  function showTab(name){ var adv=name==='advanced'; $('everydayPane').hidden=adv; $('advancedPane').hidden=!adv; $('tabEveryday').className=adv?'':'on'; $('tabAdvanced').className=adv?'on':''; preview(true); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function unb64(str) { return decodeURIComponent(escape(atob(str.replace(/\n/g, '')))); }

  /* ---------- sign-in ---------- */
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
        if (!r.ok) throw new Error('Sorry, that did not publish. Please sign in again and try once more.');
        return j;
      });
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
    var first = state.user==='davescott121@gmail.com' ? 'Dave' : state.user==='jlscott.uk@gmail.com' ? 'Jon' : '';
    $('who').textContent = state.user ? 'Signed in as ' + state.user : '';
    if(first) $('greeting').textContent = 'Hello ' + first;
    showView('home');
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

  /* ---------- load content ---------- */
  function gh(path, opts) {
    opts = opts || {};
    var headers = { 'Accept': 'application/vnd.github+json' };
    return fetch('https://api.github.com/repos/' + cfg.repo + path,
      { method: opts.method || 'GET', headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || ('GitHub error ' + r.status)); return j; }); });
  }
  function load() {
    gh('/contents/' + cfg.contentPath + '?ref=' + cfg.branch).then(function (f) {
      state.sha = f.sha;
      state.live = JSON.parse(unb64(f.content));
      state.draft = JSON.parse(JSON.stringify(state.live));
      render(); preview(true); history();
    }).catch(function (e) { status('Sorry, the current website words could not load. Please refresh the page.', false); });
  }

  /* ---------- form rendering ---------- */
  function field(label, path, opts) {
    opts = opts || {};
    var val = path.split('.').reduce(function (o, k) { return o && o[k]; }, state.draft);
    var id = 'f-' + path.replace(/\./g, '-');
    if (opts.check) return '<label><input type="checkbox" id="' + id + '" data-path="' + path + '" ' + (val ? 'checked' : '') + ' style="width:auto"> ' + label + '</label>';
    var input = opts.area
      ? '<textarea id="' + id + '" data-path="' + path + '">' + esc(val) + '</textarea>'
      : '<input id="' + id + '" data-path="' + path + '" type="' + (opts.type || 'text') + '" value="' + esc(val) + '">';
    return '<label for="' + id + '">' + label + '</label>' + input;
  }
  function listEditor(key, title, fields) {
    var items = state.draft[key] || [];
    var html = '<fieldset><legend>' + title + '</legend>';
    items.forEach(function (it, i) {
      html += '<div class="item">';
      fields.forEach(function (f) {
        html += '<label>' + f[1] + '</label><input data-list="' + key + '" data-i="' + i + '" data-k="' + f[0] + '" value="' + esc(it[f[0]]) + '">';
      });
      html += '<p class="row"><button type="button" data-remove="' + key + ':' + i + '">Remove</button></p></div>';
    });
    html += '<button type="button" data-add="' + key + '">Add ' + title.toLowerCase().replace(/s$/, '') + '</button></fieldset>';
    return html;
  }
  function render() {
    $('form').innerHTML =
      '<fieldset><legend>Announcement bar</legend>' +
        field('Show announcement', 'announcement.enabled', { check: true }) +
        field('Announcement text', 'announcement.text', { area: true }) + '</fieldset>' +
      '<fieldset><legend>Christmas / seasonal information</legend>' +
        field('Show during its dates', 'seasonal.enabled', { check: true }) +
        field('Title', 'seasonal.title') +
        field('Text', 'seasonal.text', { area: true }) +
        field('Starts', 'seasonal.start', { type: 'date' }) +
        field('Ends', 'seasonal.end', { type: 'date' }) +
        '<p class="note" id="seasonalNote"></p></fieldset>' +
      '<fieldset><legend>Opening hours</legend>' +
        field('Hours', 'hours.label') + field('Note', 'hours.note') + '</fieldset>' +
      '<fieldset><legend>Contact details</legend>' +
        field('Phone', 'contact.phone') + field('Email', 'contact.email') +
        field('Address', 'contact.address') + '</fieldset>' +
      listEditor('groups', 'Groups', [['name', 'Group name'], ['when', 'When'], ['where', 'Where'], ['description', 'Description']]) +
      listEditor('events', 'Events', [['name', 'Event name'], ['when', 'When'], ['where', 'Where'], ['description', 'Description']]) +
      listEditor('trustees', 'Trustees', [['name', 'Name'], ['role', 'Role']]);
    $('aboutText').value = (state.draft.longText || {}).about || '';
    renderSections();
    bind();
  }
  function renderSections() {
    $('sections').innerHTML = (state.draft.sections || []).map(function (s, i) {
      return '<div class="secRow"><span>' + esc(s.label) + '</span>' +
        '<label style="margin:0"><input type="checkbox" data-sec-vis="' + i + '" ' + (s.visible === false ? '' : 'checked') + ' style="width:auto"> Show</label>' +
        '<button type="button" data-sec-up="' + i + '">↑</button>' +
        '<button type="button" data-sec-down="' + i + '">↓</button></div>';
    }).join('');
    bindSections();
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
        preview(true);
      };
    });
    document.querySelectorAll('[data-list]').forEach(function (el) {
      el.oninput = function () { state.draft[el.dataset.list][+el.dataset.i][el.dataset.k] = el.value; preview(true); };
    });
    document.querySelectorAll('[data-add]').forEach(function (el) {
      el.onclick = function () { state.draft[el.dataset.add].push({ name: '', when: '', where: '', description: '', role: '' }); render(); preview(true); };
    });
    document.querySelectorAll('[data-remove]').forEach(function (el) {
      el.onclick = function () { var p = el.dataset.remove.split(':'); state.draft[p[0]].splice(+p[1], 1); render(); preview(true); };
    });
    $('aboutText').oninput = function () { state.draft.longText.about = this.value; preview(true); };
  }
  function bindSections() {
    document.querySelectorAll('[data-sec-vis]').forEach(function (el) {
      el.onchange = function () { state.draft.sections[+el.dataset.secVis].visible = el.checked; preview(true); };
    });
    [['data-sec-up', -1], ['data-sec-down', 1]].forEach(function (pair) {
      document.querySelectorAll('[' + pair[0] + ']').forEach(function (el) {
        el.onclick = function () {
          var i = +el.getAttribute(pair[0]), j = i + pair[1], arr = state.draft.sections;
          if (j < 0 || j >= arr.length) return;
          var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
          renderSections(); preview(true);
        };
      });
    });
  }

  /* ---------- preview ---------- */
  var showingAfter = true;
  function seasonalActive(c){ if(!c||!c.seasonal||!c.seasonal.enabled) return false; var t=new Date().toISOString().slice(0,10); return (!c.seasonal.start||t>=c.seasonal.start)&&(!c.seasonal.end||t<=c.seasonal.end); }
  function preview(after) {
    var c = after ? state.draft : state.live;
    var note = $('seasonalNote'); if (note) note.textContent = seasonalActive(c) ? 'Christmas/seasonal message is in its dates, so it overrides the announcement bar in the preview and on the live site.' : 'Outside its dates, so the announcement bar shows instead.';
    var bar = $('previewNote'); if (bar) bar.textContent = seasonalActive(c) ? 'Preview: Christmas/seasonal message overriding announcement bar' : '';
    showingAfter = after;
    $('showAfter').className = after ? 'on' : '';
    $('showBefore').className = after ? '' : 'on';
    var frame = $('preview');
    var send = function () {
      frame.contentWindow.postMessage(
        { type: 'bcs-cms-preview', content: after ? state.draft : state.live }, '*');
    };
    if (frame.contentWindow) send();
    frame.onload = send;
  }
  $('showAfter').onclick = function () { preview(true); };
  $('showBefore').onclick = function () { preview(false); };

  /* ---------- publish / undo / history ---------- */
  function publishContent(content, message) {
    var body = JSON.stringify(content, null, 2) + '\n';
    return brokerPublish(cfg.contentPath, body, message);
  }
  $('publish').onclick = function () {
    status('Publishing…', true);
    publishContent(state.draft, 'CMS publish by ' + (state.user || 'editor'))
      .then(function () {
        state.live = JSON.parse(JSON.stringify(state.draft));
        status('Published. The live website updates within a minute or two.', true);
        load();
      })
      .catch(function (e) { status(e.message, false); });
  };
  function history() {
    gh('/commits?path=' + cfg.contentPath + '&per_page=5').then(function (list) {
      $('history').innerHTML = list.map(function (c) {
        var m=c.commit.message, what=/undo/i.test(m)?'Last change undone':/inline/i.test(m)?'Edited on the page':'Changes published';
        var who=/davescott/i.test(m)?' by Dave':/jlscott/i.test(m)?' by Jon':'';
        return '<div class="histRow"><span>'+what+who+'</span><span class="note">'+esc(new Date(c.commit.author.date).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))+'</span></div>';
      }).join('') || '<p class="note">No changes yet.</p>';
    }).catch(function () {});
  }
  $('undo').onclick = function () {
    status('Finding previous version…', true);
    gh('/commits?path=' + cfg.contentPath + '&per_page=2').then(function (list) {
      if (list.length < 2) throw new Error('No earlier version to undo to.');
      return gh('/contents/' + cfg.contentPath + '?ref=' + list[1].sha);
    }).then(function (f) {
      var prev = JSON.parse(unb64(f.content));
      return publishContent(prev, 'CMS undo by ' + (state.user || 'editor'));
    }).then(function () {
      status('Undone. The previous version is live again shortly.', true);
      load();
    }).catch(function (e) { status(e.message, false); });
  };

  /* ---------- advanced: new page ---------- */
  $('addPage').onclick = function () {
    var title = $('pageTitle').value.trim();
    if (!title) { status('Give the page a title first.', false); return; }
    var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    var paras = $('pageBody').value.split('\n').filter(Boolean)
      .map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('\n');
    var html = '<!DOCTYPE html>\n<html lang="en-GB"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(title) + ' | Bereavement Care</title>' +
      '<link rel="stylesheet" href="styles.css"><script src="design.js"><\/script></head><body>' +
      '<main style="max-width:820px;margin:40px auto;padding:0 20px">' +
      '<h1>' + esc(title) + '</h1>\n' + paras +
      '\n<p><a href="index.html">← Back to homepage</a></p></main>' +
      '<script src="content.js"><\/script></body></html>\n';
    var done = function () { status('Page created: ' + slug + '.html — live within a minute or two.', true); };
    brokerPublish(slug + '.html', html, 'CMS new page: ' + title)
      .then(done).catch(function (e) { status(e.message, false); });
  };
  $('goEveryday').onclick=function(){ showView('workspace'); showTab('everyday'); };
  $('goAdvanced').onclick=function(){ showView('workspace'); showTab('advanced'); };
  $('backHome').onclick=function(){ showView('home'); history(); };
  $('tabEveryday').onclick=function(){ showTab('everyday'); };
  $('tabAdvanced').onclick=function(){ showTab('advanced'); };
  $('signOut').onclick=function(){ try{sessionStorage.removeItem('bcs-id-token');}catch(e){} location.reload(); };
})();

/* BCS functional layer: forms, in-page players, map embed.
   Default form mode is simulated and sends nothing. A form only becomes
   real when FORM_CONFIG below names a charity-owned destination; the
   honest link/embed patterns never claim a message was sent before the
   visitor has submitted it in the destination form itself. */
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


  /* ---- Scoped styles for wizard / player / form fixes (parity slice B).
     Injected here so functional.css/styles.css stay untouched. ---- */
  function injectStyles() {
    if (document.getElementById('bcs-functional-b')) return;
    var css = [
      '.bcs-sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
      /* Wizards */
      '.bcs-wiz{border:1px solid #d3dcd0;border-radius:18px;padding:22px;box-shadow:0 18px 40px rgba(23,63,39,.12);background:#fff;text-align:left}',
      '.bcs-wiz-meta{display:flex;justify-content:space-between;gap:12px;margin:0 0 8px;font-size:14px}',
      '.bcs-wiz-meta .bcs-wiz-kicker{font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#2e7d32}',
      '.bcs-wiz-track{height:8px;background:#f4f6f1;border:1px solid #d3dcd0;border-radius:999px;overflow:hidden;margin-bottom:18px}',
      '.bcs-wiz-bar{height:100%;background:#2f7a4d;transition:width .25s ease}',
      '.bcs-wiz h3{margin:0 0 6px}',
      '.bcs-wiz-choice{display:block;width:100%;box-sizing:border-box;min-height:72px;text-align:left;background:#f4f6f1;border:1.5px solid #b9c8b4;border-radius:14px;padding:16px;margin:0 0 12px;font:inherit;color:#1b1b1b;cursor:pointer}',
      '.bcs-wiz-choice strong{display:block;font-size:19px;margin:0 0 2px}',
      '.bcs-wiz-choice span{display:block}',
      '.bcs-wiz-choice:hover{background:#eef4ec;border-color:#2e7d32}',
      '.bcs-wiz-choice:focus-visible{outline:3px solid #14512a;outline-offset:2px}',
      '.bcs-wiz-choice[aria-current="true"]{border:2.5px solid #2e7d32;background:#e6f2e4}',
      '.bcs-wiz-nav{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:18px 0 0}',
      '.bcs-wiz-nav button{min-height:48px;padding:10px 20px;font:inherit;font-weight:700;cursor:pointer;border-radius:999px;border:2px solid #2e7d32;background:#fff;color:#14512a}',
      '.bcs-wiz-nav button:hover{background:#eef4ec}',
      '.bcs-wiz-nav button:focus-visible{outline:3px solid #14512a;outline-offset:2px}',
      '.bcs-wiz-note{margin:14px 0 0;color:#444;font-size:15px}',
      '.bcs-wiz-outcome h3{margin-top:0}',
      '.bcs-wiz-cta{display:inline-block;background:#2e7d32;color:#fff!important;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:999px;margin:8px 10px 8px 0;min-height:24px}',
      '.bcs-wiz-cta:hover{background:#14512a}',
      '.bcs-wiz-cta:focus-visible{outline:3px solid #14512a;outline-offset:2px}',
      'html[data-design="possible"] .bcs-wiz{border-radius:22px}',
      'html[data-design="possible"] .bcs-wiz-choice{border-radius:16px}',
      /* Players: reserve final audio height so loading causes no shift;
         podcast iframe stays within its button column; video title visible. */
      '.bcs-player-audio{min-height:220px}',
      '.bcs-player-audio iframe{height:220px;aspect-ratio:auto;width:100%}',
      '@media(max-width:700px){.bcs-player-audio{min-height:200px}.bcs-player-audio iframe{height:200px}}',
      '.bcs-player-podcast{max-width:100%}',
      '.bcs-player-loading{font:700 15px/1.4 Arial,sans-serif;color:#14512a;margin:0 0 8px;text-align:left}',
      '.bcs-player-podcast iframe{width:100%}',
      '.bcs-video-caption{position:absolute;left:0;right:0;bottom:0;padding:34px 18px 12px;background:linear-gradient(transparent,rgba(0,0,0,.82));color:#fff;font:700 18px/1.35 Arial,sans-serif;text-align:left;pointer-events:none}',
      '.bcs-video-facade-title{left:0;right:0;bottom:0;padding:34px 18px 12px;background:linear-gradient(transparent,rgba(0,0,0,.82));text-align:left;font-size:18px;pointer-events:none}',
      /* Form validation on every simulated form (home + contact unified),
         not only forms inside .sim-form-box. */
      '[data-sim-form] [aria-invalid="true"]{border-color:#b3261e!important;outline:2px solid rgba(179,38,30,.35)}',
      '[data-sim-form] fieldset[aria-invalid="true"]{outline:2px solid rgba(179,38,30,.35);border-color:#b3261e}',
      '[data-sim-form] .sim-error{color:#b3261e;font-weight:600;margin:.3rem 0 .6rem}',
      '[data-sim-form] .sim-cancel{min-height:52px;padding:.8rem 1.4rem;margin:1.1rem 0 0 .6rem;font:inherit;font-weight:700;cursor:pointer;border-radius:999px;border:2px solid #2e7d32;background:#fff;color:#14512a}',
      '[data-sim-form] .sim-cancel:hover{background:#eef4ec}',
      '[data-sim-form] .sim-cancel:focus-visible{outline:3px solid #14512a;outline-offset:2px}',
      '@media(max-width:700px){[data-sim-form] .sim-cancel{width:100%;margin-left:0}}',
      /* Group map fills its container like the chips/list above it. */
      '[data-group-map] [data-map-embed]{max-width:100%}',
      '[data-group-map] [data-map-embed] iframe{height:440px}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'bcs-functional-b'; st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---- 3-step wizards (get-help + join): one step visible, real routes,
     nothing sent. Markup carries every step/outcome, so without JS the
     choices and outcome links are still readable stacked. ---- */
  function initWizards() {
    document.querySelectorAll('[data-wizard]').forEach(function (root) {
      var steps = [1, 2, 3].map(function (n) { return root.querySelector('[data-wiz-step="' + n + '"]'); });
      if (steps.indexOf(null) > -1) return;
      var label = root.querySelector('[data-wiz-step-label]');
      var bar = root.querySelector('[data-wiz-bar]');
      var track = root.querySelector('[data-wiz-track]');
      var back = root.querySelector('[data-wiz-back]');
      var again = root.querySelector('[data-wiz-again]');
      var live = document.createElement('p');
      live.className = 'bcs-sr-only'; live.setAttribute('aria-live', 'polite');
      root.appendChild(live);
      var chosen = {}; var current = 1;
      function choiceLabel(btn) {
        return btn.getAttribute('data-wiz-label') ||
          ((btn.querySelector('strong') || btn).textContent || '').trim();
      }
      function pickOutcome() {
        var keys = [chosen[1] + '-' + chosen[2], chosen[2], chosen[1], 'default'];
        var outs = root.querySelectorAll('[data-wiz-outcome]');
        var picked = null;
        keys.forEach(function (k) {
          if (picked) return;
          outs.forEach(function (o) {
            if (!picked && o.getAttribute('data-wiz-outcome').split(/\s+/).indexOf(k) > -1) picked = o;
          });
        });
        outs.forEach(function (o) { o.hidden = o !== picked; });
        root.querySelectorAll('[data-wiz-echo]').forEach(function (e) {
          var n = e.getAttribute('data-wiz-echo');
          if (chosen[n + '-label']) e.textContent = chosen[n + '-label'];
        });
      }
      function show(n, focus) {
        current = n;
        steps.forEach(function (st, i) { st.hidden = i + 1 !== n; });
        if (label) label.textContent = 'Step ' + n + ' of 3';
        if (bar) bar.style.width = (n / 3 * 100) + '%';
        if (track) track.setAttribute('aria-valuenow', String(n));
        if (back) back.hidden = n === 1;
        if (n === 2) {
          var groups = root.querySelectorAll('[data-wiz-group]');
          var has = false;
          groups.forEach(function (g) { if (g.getAttribute('data-wiz-group') === chosen[1]) has = true; });
          if (has) groups.forEach(function (g) { g.hidden = g.getAttribute('data-wiz-group') !== chosen[1]; });
        }
        if (n === 3) pickOutcome();
        var h = steps[n - 1].querySelector('h3,h2');
        live.textContent = 'Step ' + n + ' of 3' + (h ? ': ' + h.textContent.trim() : '');
        if (focus && h) { h.setAttribute('tabindex', '-1'); h.focus(); }
      }
      root.querySelectorAll('[data-wiz-choice]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var stepEl = btn.closest('[data-wiz-step]');
          var n = Number(stepEl.getAttribute('data-wiz-step'));
          chosen[n] = btn.getAttribute('data-wiz-choice');
          chosen[n + '-label'] = choiceLabel(btn);
          stepEl.querySelectorAll('[data-wiz-choice]').forEach(function (b) {
            if (b === btn) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
          });
          show(Math.min(n + 1, 3), true);
        });
      });
      if (back) back.addEventListener('click', function () { show(Math.max(current - 1, 1), true); });
      if (again) again.addEventListener('click', function () {
        chosen = {};
        root.querySelectorAll('[aria-current="true"]').forEach(function (b) { b.removeAttribute('aria-current'); });
        show(1, true);
      });
      root.classList.add('bcs-wiz-live');
      show(1, false);
    });
  }

  /* ---- Forms ---- */
  /* Single place defining each form's mode/destination.
     Modes:
       simulated          default; sends nothing, says so plainly, and
                          keeps the visitor's typed answers on the page.
       google-form-link   replaces the demonstration fields with a clear
                          button to the charity-owned Google Form. The
                          visitor fills the form once, there, and only
                          Google's confirmation means it was sent.
       google-form-embed  embeds that charity Google Form in place, with
                          a direct-link fallback. Same honesty rule.
       google-form        legacy alias for google-form-link. It must
                          never open a form and claim the typed answers
                          were sent: they would not have been transferred.
       endpoint           POSTs to a charity-owned HTTPS endpoint and
                          only claims success on an OK response; typed
                          answers are kept if sending fails.
     Real responses go only to a Dave/charity-owned restricted
     destination, notification admin@bereavementcareandsupport.co.uk,
     with retention/access agreed by Dave/trustees. Never route real
     responses to Jon. Until charity URLs exist every form stays
     simulated with googleFormUrl/endpoint null. Volunteer/membership
     are dormant config only: no visitor form exists for them in twin
     parity, so do not invent one here. */
  var FORM_CONFIG = {
    contact:   { mode: 'simulated', googleFormUrl: null, endpoint: null, owner: 'Dave charity account', notification: 'admin@bereavementcareandsupport.co.uk', restricted: true },
    referral:  { mode: 'simulated', googleFormUrl: null, endpoint: null, owner: 'Dave charity account', notification: 'admin@bereavementcareandsupport.co.uk', restricted: true },
    feedback:  { mode: 'simulated', googleFormUrl: null, endpoint: null, owner: 'Dave charity account', notification: 'admin@bereavementcareandsupport.co.uk', restricted: true },
    training:  { mode: 'simulated', googleFormUrl: null, endpoint: null, owner: 'Dave charity account', notification: 'admin@bereavementcareandsupport.co.uk', restricted: true },
    volunteer: { mode: 'simulated', googleFormUrl: null, endpoint: null, owner: 'Dave charity account', notification: 'admin@bereavementcareandsupport.co.uk', restricted: true },
    membership:{ mode: 'simulated', googleFormUrl: null, endpoint: null, owner: 'Dave charity account', notification: 'admin@bereavementcareandsupport.co.uk', restricted: true }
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
      var fs = input.type === 'radio' && input.closest('fieldset');
      var wrapLabel = input.closest('label');
      if (fs) { fs.appendChild(err); fs.setAttribute('aria-invalid', 'true'); }
      else if (wrapLabel) wrapLabel.insertAdjacentElement('afterend', err);
      else input.insertAdjacentElement('afterend', err);
    }
    err.textContent = msg;
    input.setAttribute('aria-describedby', err.id);
  }
  function clearError(input) {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    var fs = input.type === 'radio' && input.closest('fieldset');
    if (fs) fs.removeAttribute('aria-invalid');
    var err = input.id && document.getElementById(input.id + '-err');
    if (err) err.remove();
    if (input.type === 'radio') {
      var form = input.closest('form');
      var groupErr = form && form.querySelector('[data-radio-err="' + input.name + '"]');
      if (groupErr) groupErr.remove();
    }
  }
  function labelText(form, input) {
    var lab = (input.id && form.querySelector('label[for="' + input.id + '"]')) || input.closest('label');
    var t = lab ? lab.textContent : (input.name || 'This field');
    return t.replace(/\*/g, '').replace(/\s+/g, ' ').trim() || input.name || 'This field';
  }
  function validate(form) {
    var firstBad = null;
    var seenRadio = {};
    form.querySelectorAll('input,textarea,select').forEach(function (input) {
      if (input.type === 'hidden' || input.disabled) return;
      if (input.type === 'radio' && seenRadio[input.name]) return;
      clearError(input);
      var v = (input.value || '').trim();
      var label = labelText(form, input);
      if (input.type === 'radio') {
        seenRadio[input.name] = true;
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
  function validGoogleFormUrl(url) {
    if (!url || typeof url !== 'string') return false;
    if (/^\/go\/(contact|referral|feedback|training)$/.test(url)) return true;
    try {
      var u = new URL(url);
      return u.protocol === 'https:' && u.hostname === 'docs.google.com' &&
        /^\/forms\//.test(u.pathname);
    } catch (e) { return false; }
  }
  function googleFormMode(cfg) {
    if (!cfg || !validGoogleFormUrl(cfg.googleFormUrl)) return null;
    if (cfg.mode === 'google-form-link' || cfg.mode === 'google-form') return 'link';
    if (cfg.mode === 'google-form-embed') return 'embed';
    return null;
  }
  function renderGoogleForm(form, cfg, mode) {
    var key = form.getAttribute('data-sim-form') || 'form';
    var label = key.charAt(0).toUpperCase() + key.slice(1) + ' form';
    form.setAttribute('data-google-form-mode', mode);
    form.removeAttribute('novalidate');
    if (mode === 'embed' && /^https:/.test(cfg.googleFormUrl)) {
      var src = cfg.googleFormUrl + (cfg.googleFormUrl.indexOf('?') === -1 ? '?' : '&') + 'embedded=true';
      form.innerHTML = '<p>Please complete the form below. Your answers are sent only when you press Submit in the form.</p>' +
        '<iframe title="' + label + '" src="' + src.replace(/"/g, '&quot;') + '" ' +
        'style="width:100%;min-height:900px;border:0" loading="lazy"></iframe>' +
        '<p>If the form does not load, <a href="' + cfg.googleFormUrl.replace(/"/g, '&quot;') +
        '" target="_blank" rel="noopener">open the ' + label.toLowerCase() + ' in a new tab</a>.</p>' +
        '<p>' + HELPLINES + '</p>';
    } else {
      form.innerHTML = '<p>Please use our secure form. It opens in a new tab, and your answers are sent only when you press Submit there.</p>' +
        '<p><a class="sim-submit" style="display:inline-block;text-decoration:none" href="' +
        cfg.googleFormUrl.replace(/"/g, '&quot;') + '" target="_blank" rel="noopener">Open the ' +
        label.toLowerCase() + '</a></p><p>' + HELPLINES + '</p>';
    }
  }
  function initForms() {
    document.querySelectorAll('form[data-sim-form]').forEach(function (form) {
      var cfg0 = FORM_CONFIG[form.getAttribute('data-sim-form')] || {};
      var gMode = googleFormMode(cfg0);
      if (gMode) { renderGoogleForm(form, cfg0, gMode); return; }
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
        var cfg = FORM_CONFIG[form.getAttribute('data-sim-form')] || {};
        if (cfg.mode === 'endpoint' && cfg.endpoint && /^https:/.test(cfg.endpoint)) {
          status.innerHTML = '<strong>Sending\u2026</strong>'; status.hidden = false;
          var done = function(ok) {
            status.innerHTML = ok ? '<strong>Thank you \u2014 your message has been sent.</strong><p>Bereavement Care will reply during office hours (Monday, Wednesday and Thursday, 9am to 3pm).</p><p>' + HELPLINES + '</p>' : '<strong>Sorry \u2014 your message could not be sent.</strong><p>Your answers are still in the form below, so nothing is lost. Please try again, or call <a href="tel:02084275720">020 8427 5720</a> or email <a href="mailto:admin@bereavementcareandsupport.co.uk">admin@bereavementcareandsupport.co.uk</a>.</p><p>' + HELPLINES + '</p>';
            if (ok) form.reset();
            status.setAttribute('tabindex','-1'); status.focus();
          };
          fetch(cfg.endpoint, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(Object.fromEntries(new FormData(form).entries()))}).then(function(r){done(r.ok);}).catch(function(){done(false);});
          return;
        }
        if (cfg.mode === 'google-form' || cfg.mode === 'google-form-link' || cfg.mode === 'google-form-embed') {
          /* Misconfigured real form (no valid charity URL): never claim
             sent, never discard typed answers. Fall through to the
             demonstration wording below, which says nothing was sent. */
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
        /* Typed answers stay in the form: a demonstration must not
           silently discard what a bereaved visitor just wrote. */
      });
      form.querySelectorAll('input,textarea,select').forEach(function (input) {
        input.addEventListener('input', function () { clearError(input); });
        input.addEventListener('change', function () { clearError(input); });
      });
      form.querySelectorAll('[data-sim-cancel]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          form.reset();
          form.querySelectorAll('input,textarea,select').forEach(clearError);
          var st = form.querySelector('.sim-status');
          if (st) { st.hidden = true; st.innerHTML = ''; }
          var first = form.querySelector('input,textarea,select');
          if (first) first.focus();
        });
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
      var isPodcast = !isVideo && /podcast/i.test(title);
      var box = document.createElement('div');
      box.className = 'bcs-player bcs-player-' + kind +
        (isVideo ? ' bcs-player-video' : isPodcast ? ' bcs-player-podcast' : ' bcs-player-audio');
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
        if (poster) {
          var caption = document.createElement('span');
          caption.className = 'bcs-video-caption';
          caption.textContent = title;
          btn.appendChild(caption);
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
          ? (a.closest('.bc-podcast-band') ? '' : '\uD83D\uDD0A ') + title.replace(/[<>&"]/g, '')
          : '<span aria-hidden="true">\u25B6</span> Play here: ' + title.replace(/[<>&"]/g, '');
        btn.setAttribute('aria-label', 'Play here: ' + title);
      }
      box.appendChild(btn);
      if (isVideo) { var hint=document.createElement('p'); hint.className='bcs-video-hint-below'; hint.textContent='Select to play \u2014 video controls appear in the player.'; box.appendChild(hint); }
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
        if (isPodcast && btn.offsetWidth) {
          box.style.width = btn.offsetWidth + 'px';
          box.style.maxWidth = '100%';
        }
        box.classList.add('bcs-player-loaded');
        box.setAttribute('aria-busy', 'true');
        var loading = document.createElement('p');
        loading.className = 'bcs-player-loading';
        loading.setAttribute('role', 'status');
        loading.textContent = 'Loading player\u2026 if it stays black, press play inside it.';
        frame.addEventListener('load', function () {
          box.removeAttribute('aria-busy');
          /* Keep hint visible: Drive iframe load fires while the
             player is still black, so removing it hid the signpost
             exactly when it was needed (phone retest). */
          loading.textContent = 'Player loaded \u2014 if it looks black, press play inside it.';
        });
        var cap2 = document.createElement('p');
        cap2.className = 'bcs-player-title';
        cap2.textContent = title;
        box.replaceChild(frame, btn);
        if (typeof hint !== 'undefined' && hint) hint.textContent='If the player looks black, press play inside it.';
        box.insertBefore(loading, frame);
        box.insertBefore(cap2, loading);
        if (/drive\.google\.com/.test(src)) {
          var fb = document.createElement('p');
          fb.className = 'bcs-player-fallback';
          fb.innerHTML = 'If the player stays black, press play inside it, or ' +
            '<a href="' + a.href.replace(/"/g, '&quot;') + '" target="_blank" rel="noopener">open it in Google Drive</a>.';
          box.appendChild(fb);
        }
      });
    });
  }

  /* ---- Map embed (click-to-load, fallback link kept) ---- */
  function initMaps() {
    document.querySelectorAll('[data-map-embed]').forEach(function (box) {
      if (!box.getAttribute('data-map-src') || box.querySelector('button,iframe')) return;
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'bcs-map-btn';
      var title0 = box.getAttribute('data-map-title') || 'Map';
      btn.textContent = 'Show map: ' + title0.replace(/^Map:\s*/, '');
      box.appendChild(btn);
      btn.addEventListener('click', function () {
        var frame = document.createElement('iframe');
        frame.src = box.getAttribute('data-map-src');
        frame.title = box.getAttribute('data-map-title') || 'Map';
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

  /* ---- Group map day filter: chips filter the list, the click-to-load
     embed query, and a multi-venue Google Maps link. No map loads until
     the visitor taps Show map (privacy, deliberate). ---- */
  function initGroupMap() {
    var root = document.querySelector('[data-group-map]');
    if (!root) return;
    var items = Array.prototype.slice.call(root.querySelectorAll('[data-days]'));
    var embed = root.querySelector('[data-map-embed]');
    var allLink = root.querySelector('[data-map-all-link]');
    function venueOf(li) {
      return {
        name: ((li.querySelector('h3') || {}).textContent || '').replace(/^\s*\d+\s*/, '').trim(),
        query: li.getAttribute('data-map-query') || ((li.querySelector('h3') || {}).textContent || '').trim()
      };
    }
    function embedSrc(venues) {
      if (venues.length === 1) {
        return 'https://www.google.com/maps?q=' + encodeURIComponent(venues[0].query) + '&output=embed';
      }
      var rest = venues.slice(1).map(function (v) { return encodeURIComponent(v.query); }).join('+to:');
      return 'https://www.google.com/maps?saddr=' + encodeURIComponent(venues[0].query) +
        '&daddr=' + rest + '&output=embed';
    }
    function mapsLink(venues) {
      if (venues.length === 1) {
        return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(venues[0].query);
      }
      var mid = venues.slice(1, -1).map(function (v) { return encodeURIComponent(v.query); }).join('%7C');
      return 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(venues[0].query) +
        '&destination=' + encodeURIComponent(venues[venues.length - 1].query) +
        (mid ? '&waypoints=' + mid : '');
    }
    function apply(day, dayName) {
      var venues = [];
      items.forEach(function (li) {
        var show = day === 'all' || li.getAttribute('data-days').split(' ').indexOf(day) > -1;
        li.hidden = !show;
        if (show) venues.push(venueOf(li));
      });
      if (!venues.length) return;
      var what = day === 'all' ? 'all ' + venues.length + ' drop-in venues'
        : dayName + ' groups (' + venues.length + (venues.length === 1 ? ' venue' : ' venues') + ')';
      if (embed) {
        embed.setAttribute('data-map-src', embedSrc(venues));
        embed.setAttribute('data-map-title', 'Map: ' + what);
        var frame = embed.querySelector('iframe');
        var btn = embed.querySelector('button');
        if (frame) { if (frame.src !== embedSrc(venues)) frame.src = embedSrc(venues); frame.title = 'Map: ' + what; }
        if (btn) btn.textContent = 'Show map: ' + what;
      }
      if (allLink) {
        allLink.href = mapsLink(venues);
        allLink.textContent = venues.length === 1
          ? 'Open ' + venues[0].name + ' in Google Maps'
          : 'Open ' + (day === 'all' ? 'all ' + venues.length : 'these ' + venues.length) + ' venues in Google Maps';
      }
    }
    root.querySelectorAll('[data-map-day]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        root.querySelectorAll('[data-map-day]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        apply(btn.getAttribute('data-map-day'), btn.textContent.trim());
      });
    });
    apply('all', 'All days');
  }

  ready(function () {
    injectStyles();
    initWizards();
    rewriteLinks();
    initForms();
    initPlayers();
    initMaps();
    document.querySelectorAll('[data-toggle-form]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var t = document.getElementById(a.getAttribute('data-toggle-form'));
        if (!t) return;
        e.preventDefault();
        var open = t.hidden;
        t.hidden = !open;
        a.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) { t.scrollIntoView({behavior:'smooth',block:'start'});
          var f = t.querySelector('input,select,textarea'); if (f) f.focus({preventScroll:true}); }
      });
    });

    /* Direct #referral-form load: open collapsed form and land on it
       (was landing at top, form hidden). Checkbox must not look
       invalid before interaction: clear any aria-invalid on init. */
    document.querySelectorAll('form[data-sim-form] [aria-invalid]').forEach(function(el){el.removeAttribute('aria-invalid');});
    if (location.hash) {
      var hashTarget = document.getElementById(location.hash.slice(1));
      if (hashTarget && hashTarget.hidden && hashTarget.querySelector('form')) {
        hashTarget.hidden = false;
        var tog = document.querySelector('[data-toggle-form="' + hashTarget.id + '"]');
        if (tog) tog.setAttribute('aria-expanded', 'true');
        setTimeout(function(){ hashTarget.scrollIntoView({block:'start'}); }, 60);
      }
    }
    initFinder();
    initGroupMap();
    // Hide past events (live widgets do the same via data-end)
    var today = new Date(); today.setHours(0,0,0,0);
    document.querySelectorAll('[data-end]').forEach(function (el) {
      if (new Date(el.getAttribute('data-end') + 'T23:59:59') < today) el.hidden = true;
    });
    /* Renumber visible Upcoming Events after past items hide, so the
       list never starts at 2 (phone audit: Carol Singing had passed). */
    var evNum = 0;
    document.querySelectorAll('.bcup article[data-end]').forEach(function (art) {
      if (art.hidden) return;
      evNum += 1;
      var h = art.querySelector('h2,h3,h4');
      if (h) h.textContent = h.textContent.replace(/^\s*\d+\.\s*/, evNum + '. ');
    });
    new MutationObserver(function () { rewriteLinks(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-design'] });
  });
})();

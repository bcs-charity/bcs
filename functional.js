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

  /* ---- In-page players (click-to-load facade, fallback link kept) ---- */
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
      var title = a.getAttribute('data-title') || a.textContent.trim();
      var box = document.createElement('div');
      box.className = 'bcs-player bcs-player-' + kind;
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'bcs-player-btn';
      var orig = design() === 'original';
      btn.innerHTML = orig
        ? '🔊 ' + title.replace(/[<>&"]/g, '')
        : '<span aria-hidden="true">▶</span> Play here: ' + title.replace(/[<>&"]/g, '');
      btn.setAttribute('aria-label', 'Play here: ' + title);
      var note = document.createElement('p');
      note.className = 'bcs-player-note';
      note.innerHTML = orig
        ? '<a href="' + a.href + '" target="_blank" rel="noopener">Open in Google Drive</a>'
        : 'Plays in this page. If it does not load, ' +
          '<a href="' + a.href + '" target="_blank" rel="noopener">open it in Google Drive instead</a>';
      box.appendChild(btn); box.appendChild(note);
      a.insertAdjacentElement('afterend', box);
      a.hidden = true;
      btn.addEventListener('click', function () {
        btn.disabled = true; btn.textContent = 'Loading player…';
        var frame = document.createElement('iframe');
        frame.src = src;
        frame.title = title;
        frame.loading = 'lazy';
        frame.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture');
        frame.setAttribute('allowfullscreen', '');
        var done = false;
        frame.addEventListener('load', function () {
          done = true;
          box.classList.add('bcs-player-loaded');
          note.innerHTML = 'If the player stays blank, ' +
            '<a href="' + a.href + '" target="_blank" rel="noopener">open it in Google Drive instead</a>.';
        });
        setTimeout(function () {
          if (!done) note.innerHTML = 'The player is taking a while. ' +
            '<a href="' + a.href + '" target="_blank" rel="noopener">Open it in Google Drive instead</a>.';
        }, 9000);
        box.insertBefore(frame, note);
        btn.remove();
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

  ready(function () {
    rewriteLinks();
    initForms();
    initPlayers();
    initMaps();
    new MutationObserver(function () { rewriteLinks(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-design'] });
  });
})();

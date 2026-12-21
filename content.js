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
  function apply(c, highlight) {
    if (!c) return;
    // Announcement bar: seasonal message wins while in its date range.
    var msg = document.getElementById('rotmsg');
    if (msg) {
      if (inSeason(c.seasonal)) msg.textContent = c.seasonal.title + ' — ' + c.seasonal.text;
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
    [['groups', 'group'], ['events', 'event'], ['trustees', 'trustee']].forEach(function (pair) {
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
    if (highlight) {
      document.querySelectorAll('[data-cms]').forEach(function (el) {
        el.style.outline = '3px solid #f2b705'; el.style.outlineOffset = '2px';
      });
      var bar = document.getElementById('announce');
      if (bar) { bar.style.outline = '3px solid #f2b705'; }
    }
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

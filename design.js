// BCS twin design switcher: Original (faithful to live production) is the default.
// Variants are CSS themes over the same pages/content. Choice persists in
// localStorage and can be shared via ?design=original|improved|calm
(function () {
  var DESIGNS = ['original', 'improved', 'calm'];
  var LABELS = { original: 'Original', improved: 'Improved', calm: 'Calm modern' };
  function valid(d) { return DESIGNS.indexOf(d) !== -1; }
  function initial() {
    var q = new URLSearchParams(location.search).get('design');
    if (valid(q)) return q;
    try { var s = localStorage.getItem('bcs-design'); if (valid(s)) return s; } catch (e) {}
    return 'original';
  }
  var current = initial();
  document.documentElement.setAttribute('data-design', current);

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
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Choose a design');
    var label = document.createElement('span');
    label.textContent = 'Design:';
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
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();

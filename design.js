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
// Announcement rotation with colour slides + sticky header shrink (production behaviour)
(function(){
  var msgs=[['Free, confidential bereavement support in Harrow and Hillingdon','#3db54a'],['Office open Monday, Wednesday and Thursday, 9am to 3pm','#ffbe00'],['Support for grieving children, young people and adults','#7ed3a6'],['Support for as long as you need it — no time limit','#a8d8ea']],i=0;
  function tick(){var a=document.getElementById('announce'),m=document.getElementById('rotmsg');if(!a||!m)return;i=(i+1)%msgs.length;m.textContent=msgs[i][0];if(document.documentElement.getAttribute('data-design')==='original')a.style.background=msgs[i][1];}
  setInterval(tick,4000);
  addEventListener('scroll',function(){var h=document.querySelector('header');if(h)h.classList.toggle('shrunk',scrollY>80);},{passive:true});
})();
// Rotating testimonial quote (production behaviour)
(function(){var q=["“You will be listened to without judgement.”","“You do not need the right words. We are here to listen.”","“Support for as long as you need it.”","“I did not need advice, I needed someone to sit beside me.”","“Some days I just needed a gentle voice at the end of the phone.”"],i=0;setInterval(function(){var el=document.getElementById('bcQuote');if(!el)return;el.style.opacity='0';setTimeout(function(){i=(i+1)%q.length;el.textContent=q[i];el.style.opacity='1';},650);},5200);})();
// Auto-fit hero H1 to viewport (mirrors production GoDaddy WideInset JS).
// Fixed vw sizing clipped on real Chrome where Abril Fatface actually
// loads (wider than headless fallback) / Windows display scaling shrinks
// the CSS viewport. Measure rendered text and scale font to fit with
// 95% of viewport width (pure proportion, no px cap), whatever font/viewport is real.
(function () {
  function fit() {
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

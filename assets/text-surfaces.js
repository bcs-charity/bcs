/* BCS text translation surfaces (26 Dec 2026).
   Draft native-unchecked translations from
   docs/translations/text-translations-consolidated-2026-12-26.json.
   Background/gated-ready: no live homepage link, no announcement.
   Wizard answers stay on this page only: no storage, no sending,
   no analytics. Signpost only — no eligibility, urgency or
   safeguarding judgement. Crisis wording: English authoritative.
   Human support is in English; no translators are promised. */
(function () {
  var code = (location.hash.slice(1) || 'en');
  if (!window.BCS_TEXT || !window.BCS_TEXT[code]) code = 'en';
  var T = window.BCS_TEXT[code], EN = window.BCS_TEXT.en;
  var VALS = {
    phone: '020 8427 5720', charity_number: '1157002',
    address: 'The Lodge, 64 Pinner Rd, Harrow HA1 4HZ',
    email: 'admin@bereavementcareandsupport.co.uk',
    website: 'bereavementcareandsupport.co.uk'
  };
  function tr(k) {
    var s = T[k] || EN[k] || k;
    Object.keys(VALS).forEach(function (p) { s = s.split('{' + p + '}').join(VALS[p]); });
    return s;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function p(k) { return '<p>' + esc(tr(k)) + '</p>'; }
  function draft() { return '<p class="ts-draft">' + esc(tr('shared.draft')) + '</p>'; }
  function listen(surface) {
    return '<p><button type="button" class="ts-listen" aria-pressed="false" data-audio="' + surface + '">▶ ' +
      esc(tr('knowledge_pack.audio_version')) + '</button> <span class="ts-draft">' +
      esc(tr('shared.draft')) + '</span></p>';
  }
  function crisisNote() {
    return '<div class="ts-crisis-note"><p><strong>' + esc(tr('shared.crisis_english')) +
      '</strong></p><p lang="en" dir="ltr">Urgent help: Samaritans <a href="tel:116123">116 123</a> · ' +
      'Shout: text SHOUT to 85258 · Childline <a href="tel:08001111">0800 1111</a>. ' +
      'The English wording is authoritative.</p></div>';
  }
  function contactBtns(extra) {
    return '<p class="actions"><a class="btn" href="tel:+442084275720">' + esc(tr('shared.phone')) +
      '</a><button type="button" data-goto="callback">' + esc(tr('shared.callback')) + '</button>' +
      (extra || '') + '</p>' + p('shared.office_hours');
  }

  /* Drop-in groups: venue names/addresses are proper nouns, kept in
     English; day/time labels use the translated strings. Source:
     drop-in-support-groups.html in this repo. */
  var GROUPS = [
    { name: 'Mill Hill', venue: 'Hartley Hall (Green Room), Flower Lane, Mill Hill, London NW7 2JA', phone: '07773 618712',
      meets: [['monday', 'dropin.second_monday', '6.30–8pm'], ['friday', 'dropin.last_friday', '1.30–3pm'],
              ['friday', 'dropin.mens_group', '3.30–5pm']] },
    { name: 'Northwood', venue: 'Holy Trinity Church, Church Hall, Gateway Close, off Rickmansworth Road, HA6 2RP', phone: '01923 822990',
      meets: [['tuesday', 'dropin.third_tuesday', '10am–12 noon']] },
    { name: 'Hillingdon', venue: 'Dovetail Bereavement Support, Hillingdon Park Baptist Church, 25 Hercies Road, Hillingdon, UB10 9LS', phone: '07503 772428',
      meets: [['monday', 'dropin.first_monday', '10–11.30am']] },
    { name: 'Ickenham', venue: 'St Giles Church Hall, 1 High Road, Ickenham, UB10 8LE', phone: '01895 622971',
      meets: [['monday', 'dropin.third_monday', '2–3.30pm']] },
    { name: 'Uxbridge Footprints', venue: "St Margaret's Church, Windsor Street, Uxbridge UB8 1AB", phone: '01895 258766',
      meets: [['monday', 'dropin.every_monday', '10.30–11.30am']] },
    { name: 'Wealdstone', venue: 'Holy Trinity Church, High Street, Wealdstone, HA3 5QX', phone: '020 8863 6131',
      meets: [['thursday', 'dropin.every_thursday', '10.30am–12 noon']] }
  ];

  var WIZ = {
    dropin: {
      title: 'dropin.title', intro: 'dropin.intro',
      questions: [{ q: 'dropin.q_day', help: 'dropin.day_help', options: [
        ['all', 'dropin.all_days'], ['monday', 'dropin.monday'], ['tuesday', 'dropin.tuesday'],
        ['thursday', 'dropin.thursday'], ['friday', 'dropin.friday'], ['unsure', 'shared.not_sure']] }],
      ending: function (a) {
        var day = a[0];
        if (day === 'unsure') {
          return '<h3>' + esc(tr('dropin.not_sure_talk')) + '</h3>' + p('dropin.outside_hours') +
            p('dropin.bring_translator') + contactBtns();
        }
        var rows = [];
        GROUPS.forEach(function (g) {
          g.meets.forEach(function (m) {
            if (day === 'all' || m[0] === day) rows.push({ g: g, when: m[1], time: m[2] });
          });
        });
        if (!rows.length) return p('dropin.no_group_day') + contactBtns();
        var h = '<h3>' + esc(tr(rows.length > 1 ? 'dropin.your_groups' : 'dropin.your_group')) + '</h3>' +
          p('dropin.full_details');
        rows.forEach(function (r) {
          h += '<article class="card ts-group"><h4>' + esc(r.g.name) + '</h4>' +
            '<p><strong>' + esc(tr('dropin.when')) + ':</strong> ' + esc(tr(r.when)) + ' · ' + esc(r.time) + '</p>' +
            '<p><strong>' + esc(tr('dropin.venue')) + ':</strong> <span dir="ltr">' + esc(r.g.venue) + '</span></p>' +
            '<p><strong>' + esc(tr('dropin.phone_label')) + ':</strong> <a dir="ltr" href="tel:+44' +
            r.g.phone.replace(/^0/, '').replace(/ /g, '') + '">' + esc(r.g.phone) + '</a></p>' +
            '<p><a href="https://www.google.com/maps/search/?api=1&query=' +
            encodeURIComponent(r.g.venue) + '" target="_blank" rel="noopener">' +
            esc(tr('dropin.directions')) + '</a></p></article>';
        });
        h += '<h4>' + esc(tr('dropin.good_to_know')) + '</h4>' + p('dropin.just_turn_up') +
          p('dropin.private_chat') + p('dropin.bring_translator') + p('shared.check_before_travel') +
          p('shared.group_language') + contactBtns();
        return h;
      }
    },
    children: {
      title: 'children.title', intro: 'children.intro',
      questions: [
        { q: 'children.q_who', options: [
          ['child', 'children.child_5_11'], ['young', 'children.young_12_17'],
          ['adult', 'children.young_adult_18_25'], ['school', 'children.school'],
          ['unsure', 'shared.not_sure']] },
        { q: 'children.q_need', options: [
          ['understand', 'children.understand_behaviour'], ['onetoone', 'children.one_to_one'],
          ['school', 'children.school_support'], ['referral', 'children.referral'],
          ['talk', 'children.talk_first'], ['none', 'shared.none']] }],
      ending: function (a) {
        var h = p('children.safe_space');
        if (a[0] === 'child') h += p('children.creative');
        if (a[0] === 'young' || a[0] === 'adult') h += p('children.adolescent');
        if (a[0] === 'school' || a[1] === 'school') h += p('children.school_liaison') + p('children.professional_help');
        h += p('children.visiting_scheme') + p('children.home_school');
        if (a[1] === 'referral') {
          h += p('children.referral_who') + p('children.parent_consent') +
            p('children.referral_fields') + p('children.no_child_surname');
        }
        h += p('children.language_children') + p('shared.personal_translation') +
          p('shared.consent_confidentiality');
        h += contactBtns('<a class="btn green" href="mailto:admin@bereavementcareandsupport.co.uk?subject=Referral">' +
          esc(tr('children.end_refer')) + '</a>');
        return h;
      }
    },
    support_us: {
      title: 'support_us.title', intro: 'support_us.intro',
      questions: [
        { q: 'support_us.q_how', options: [
          ['volunteer', 'support_us.volunteer'], ['donate', 'support_us.donate'],
          ['fundraise', 'support_us.fundraise'], ['business', 'support_us.business'],
          ['unsure', 'shared.not_sure']] },
        { q: 'support_us.q_how', branch: true, optionsBy: {
          volunteer: [['time', 'support_us.volunteer_time'], ['skills', 'support_us.volunteer_skills'],
                      ['mix', 'support_us.volunteer_mix']],
          donate: [['once', 'support_us.donate_once'], ['regular', 'support_us.donate_regular'],
                   ['memory', 'support_us.donate_memory'], ['legacy', 'support_us.donate_legacy']],
          fundraise: [['event', 'support_us.fundraise_event'], ['collection', 'support_us.fundraise_collection'],
                      ['committee', 'support_us.fundraise_committee']],
          business: [['membership', 'support_us.business_membership'], ['gift', 'support_us.business_gift'],
                     ['skills', 'support_us.business_skills']],
          unsure: [['none', 'shared.none']] } }],
      ending: function (a) {
        var h = '';
        if (a[0] === 'volunteer') h += p('support_us.volunteer_training');
        if (a[0] === 'donate' || a[0] === 'fundraise' || a[0] === 'business') {
          h += p('support_us.donate_free') + p('support_us.gift_aid');
        }
        h += p('support_us.no_pressure') + p('support_us.next_conversation');
        var extra = '';
        if (a[0] === 'donate') extra = '<a class="btn green" href="you-can-donate-here-1.html">' + esc(tr('support_us.donate_button')) + '</a>';
        if (a[0] === 'volunteer') extra = '<a class="btn green" href="join-our-team.html">' + esc(tr('support_us.join_team')) + '</a>';
        if (a[0] === 'business') extra = '<a class="btn green" href="membership.html">' + esc(tr('support_us.membership')) + '</a>';
        return h + contactBtns(extra);
      }
    },
    supporting_someone: {
      title: 'supporting_someone.title', intro: 'supporting_someone.intro',
      questions: [
        { q: 'supporting_someone.q_relationship', options: [
          ['family', 'supporting_someone.family'], ['friend', 'supporting_someone.friend'],
          ['colleague', 'supporting_someone.colleague'], ['neighbour', 'supporting_someone.neighbour'],
          ['child', 'supporting_someone.child']] },
        { q: 'supporting_someone.q_worry', options: [
          ['say', 'supporting_someone.what_say'], ['withdraw', 'supporting_someone.they_withdraw'],
          ['practical', 'supporting_someone.practical'], ['urgent', 'supporting_someone.urgent_worry'],
          ['refer', 'supporting_someone.refer_them']] }],
      ending: function (a) {
        var h = '';
        if (a[1] === 'urgent') h += p('supporting_someone.safety') + crisisNote();
        h += p('supporting_someone.listen') + p('supporting_someone.name_person') +
          p('supporting_someone.avoid_cliches') + p('supporting_someone.keep_contact');
        if (a[1] === 'practical' || a[1] === 'withdraw') h += p('supporting_someone.practical_offer');
        if (a[1] === 'refer') h += p('supporting_someone.consent_referral');
        if (a[0] === 'child') h += p('children.language_children');
        h += p('supporting_someone.translation_help') + p('supporting_someone.supporter_grief');
        h += contactBtns('<a class="btn green" href="mailto:admin@bereavementcareandsupport.co.uk?subject=Referral">' +
          esc(tr('supporting_someone.end_refer')) + '</a>');
        return h;
      }
    }
  };

  var state = {};
  Object.keys(WIZ).forEach(function (id) { state[id] = { step: 0, answers: [] }; });

  function wizHtml(id) {
    var w = WIZ[id], st = state[id];
    var h = '<h2>' + esc(tr(w.title)) + '</h2>' + draft() + p(w.intro) + listen(id) +
      '<p class="ts-note">' + esc(tr('shared.answers_not_sent')) + ' ' + esc(tr('shared.signpost_only')) + '</p>';
    if (st.answers.length) {
      h += '<p class="ts-choices"><strong>' + esc(tr('shared.your_choices')) + ':</strong> ' +
        st.answers.map(function (a, i) {
          var opts = optionsFor(w, i, st.answers);
          var found = opts.filter(function (o) { return o[0] === a; })[0];
          return esc(found ? tr(found[1]) : a);
        }).join(' · ') + '</p>';
    }
    if (st.step < w.questions.length) {
      var q = w.questions[st.step];
      h += '<h3 tabindex="-1">' + esc(tr(q.q)) + '</h3>';
      if (q.help) h += p(q.help);
      h += '<div class="ts-options">' + optionsFor(w, st.step, st.answers).map(function (o) {
        return '<button type="button" data-wiz="' + id + '" data-val="' + o[0] + '">' + esc(tr(o[1])) + '</button>';
      }).join('') + '</div>';
    } else {
      h += w.ending(st.answers);
    }
    h += '<p class="actions">';
    if (st.step > 0) h += '<button type="button" data-back="' + id + '">' + esc(tr('shared.back')) + '</button>';
    if (st.step > 0 || st.answers.length) h += '<button type="button" data-restart="' + id + '">' + esc(tr('shared.restart')) + '</button>';
    h += '<button type="button" data-goto="callback">' + esc(tr('shared.talk_person')) + '</button>' +
      '<button type="button" data-goto="ts-crisis">' + esc(tr('shared.urgent_now')) + '</button></p>';
    return h;
  }
  function optionsFor(w, i, answers) {
    var q = w.questions[i];
    if (q.optionsBy) return q.optionsBy[answers[0]] || q.optionsBy.unsure;
    return q.options;
  }

  function sharedHtml() {
    var keys = ['shared.english_service', 'shared.personal_translation', 'shared.personal_choice',
      'shared.consent_confidentiality', 'shared.child_translator_no', 'shared.written_only',
      'shared.referral_language', 'shared.onboarding_language', 'shared.visit_translation',
      'shared.call_translation', 'shared.group_language', 'shared.no_interpreter_promise',
      'shared.signpost_interpreters', 'shared.free_confidential', 'shared.office_hours', 'shared.phone'];
    return '<section class="card" id="ts-shared"><h2>' + esc(tr('shared.english_service')) + '</h2>' +
      draft() + listen('shared') + keys.map(p).join('') + crisisNote() + '</section>';
  }

  function leafletHtml() {
    var body = '<div class="ts-leaflet" id="ts-leaflet-print">' +
      '<h3>' + esc(tr('leaflet.title')) + '</h3><p><strong>' + esc(tr('leaflet.strapline')) + '</strong></p>' +
      ['leaflet.who_we_help', 'leaflet.what_we_offer', 'leaflet.first_contact',
       'leaflet.initial_conversation', 'leaflet.appropriate_support', 'leaflet.visits',
       'leaflet.groups', 'leaflet.children', 'leaflet.language_box'].map(p).join('') +
      '<p>' + esc(tr('leaflet.qr')) + ': <a href="languages.html#' + code + '">bereavementcareandsupport.co.uk/languages</a></p>' +
      p('leaflet.large_print') + p('leaflet.charity_number') +
      '<p dir="ltr">' + esc(tr('leaflet.address')) + '</p>' +
      '<p dir="ltr">' + esc(tr('leaflet.email')) + '</p>' +
      '<p dir="ltr">' + esc(tr('leaflet.website')) + '</p>' +
      '<p dir="ltr">020 8427 5720</p></div>';
    return '<section class="card" id="ts-leaflet"><h2>' + esc(tr('leaflet.title')) + '</h2>' + draft() +
      listen('leaflet') + body +
      '<p class="actions"><button type="button" data-leaflet-download>' + esc(tr('leaflet.download')) +
      '</button><button type="button" data-leaflet-print>' + esc(tr('leaflet.print')) + '</button></p></section>';
  }

  function knowledgeHtml() {
    var items = [
      ['knowledge_pack.first_days', 'ts-shared'], ['knowledge_pack.practical_steps', 'ts-shared'],
      ['knowledge_pack.grief_feelings', 'ts-supporting_someone'],
      ['knowledge_pack.children_grief', 'ts-children'],
      ['knowledge_pack.supporting_others', 'ts-supporting_someone'],
      ['knowledge_pack.groups_visits', 'ts-dropin'],
      ['knowledge_pack.money_paperwork', 'ts-shared'],
      ['knowledge_pack.anniversaries', 'ts-supporting_someone'],
      ['knowledge_pack.when_more_help', 'ts-crisis'], ['knowledge_pack.crisis', 'ts-crisis'],
      ['knowledge_pack.contacts', 'callback']];
    return '<section class="card" id="ts-knowledge"><h2>' + esc(tr('knowledge_pack.title')) + '</h2>' +
      draft() + p('knowledge_pack.intro') + listen('knowledge_pack') +
      '<h3>' + esc(tr('knowledge_pack.contents')) + '</h3><ul class="ts-contents">' +
      items.map(function (it) {
        return '<li><button type="button" data-goto="' + it[1] + '">' + esc(tr(it[0])) + '</button></li>';
      }).join('') + '</ul>' +
      '<p>' + esc(tr('knowledge_pack.read_listen')) + ' · ' + esc(tr('knowledge_pack.wizard_version')) +
      ' · <button type="button" data-goto="ts-leaflet">' + esc(tr('knowledge_pack.leaflet_version')) + '</button></p>' +
      '<p class="ts-note">' + esc(tr('knowledge_pack.watch')) + ' / ' + esc(tr('knowledge_pack.download_pdf')) +
      ': ' + esc(tr('shared.draft')) + '</p>' +
      p('knowledge_pack.drawings_note') + p('knowledge_pack.check_details') +
      p('knowledge_pack.language_note') + '</section>';
  }

  function render() {
    var el = document.getElementById('textSurfaces');
    if (!el) return;
    el.innerHTML = sharedHtml() +
      Object.keys(WIZ).map(function (id) {
        return '<section class="card wizard" id="ts-' + id + '">' + wizHtml(id) + '</section>';
      }).join('') +
      leafletHtml() + knowledgeHtml() +
      '<section class="crisis" id="ts-crisis"><h2>' + esc(tr('knowledge_pack.crisis')) + '</h2>' +
      crisisNote() + '</section>';
    restoreAudioBtn();
  }

  function audioState() {
    return window.__BCS_AUDIO_STATE || (window.__BCS_AUDIO_STATE =
      { audio: null, btn: null, label: '', loading: null, speechBtn: null, speechLabel: '', surface: null });
  }
  function setBtn(btn, label, playing) {
    if (!btn) return;
    btn.textContent = (playing ? '⏸ ' : '▶ ') + label;
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btn.classList.toggle('playing', !!playing);
  }
  function stopAudio() {
    var st = audioState();
    if (st.audio) { st.audio.pause(); try { st.audio.currentTime = 0; } catch (e) {} }
    if (st.btn) setBtn(st.btn, st.label, false);
    st.audio = null; st.btn = null; st.label = ''; st.surface = null;
  }
  function stopSpeech() {
    var st = audioState();
    try { speechSynthesis.cancel(); } catch (e) {}
    if (st.speechBtn) {
      st.speechBtn.textContent = '🔊 ' + st.speechLabel;
      st.speechBtn.setAttribute('aria-pressed', 'false');
      st.speechBtn.classList.remove('playing');
    }
    st.speechBtn = null; st.speechLabel = '';
  }
  function restoreAudioBtn() {
    var st = audioState();
    if (!st.surface || st.surface === 'welcome') return;
    var btn = document.querySelector && document.querySelector('[data-audio="' + st.surface + '"]');
    if (btn && st.audio) {
      st.btn = btn;
      setBtn(btn, st.label, !st.audio.paused);
    }
  }
  function playAudio(surface, btn) {
    var st = audioState(), label = tr('knowledge_pack.audio_version');
    if (st.btn === btn && st.audio && st.surface === surface) {
      if (st.audio.paused) { st.audio.play(); setBtn(btn, label, true); }
      else { st.audio.pause(); setBtn(btn, label, false); }
      return;
    }
    if (st.loading === btn) return;
    stopSpeech(); stopAudio();
    function go() {
      st.loading = null;
      var src = window.BCS_AUDIO && window.BCS_AUDIO[code] && window.BCS_AUDIO[code][surface];
      btn.disabled = false;
      if (!src) { setBtn(btn, label, false); return; }
      var a = new Audio(src);
      st.audio = a; st.btn = btn; st.label = label; st.surface = surface;
      a.onended = function () { if (st.audio === a) stopAudio(); };
      a.onerror = function () { if (st.audio === a) stopAudio(); };
      setBtn(btn, label, true);
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { if (st.audio === a) stopAudio(); });
    }
    if (window.BCS_AUDIO && window.BCS_AUDIO[code]) { go(); return; }
    st.loading = btn; btn.disabled = true; btn.textContent = '… ' + label;
    var s = document.createElement('script');
    s.src = 'assets/audio-text-' + code + '.js?v=1';
    s.onload = go;
    s.onerror = function () { st.loading = null; btn.disabled = false; setBtn(btn, label, false); };
    document.head.appendChild(s);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.wiz) {
      var st = state[b.dataset.wiz];
      st.answers[st.step] = b.dataset.val;
      st.answers.length = st.step + 1;
      st.step++;
      render();
      var sec = document.getElementById('ts-' + b.dataset.wiz);
      if (sec) sec.scrollIntoView({ block: 'start' });
    } else if (b.dataset.back) {
      var s2 = state[b.dataset.back];
      s2.step = Math.max(0, s2.step - 1);
      s2.answers.length = s2.step;
      render();
    } else if (b.dataset.restart) {
      state[b.dataset.restart] = { step: 0, answers: [] };
      render();
      var sec2 = document.getElementById('ts-' + b.dataset.restart);
      if (sec2) sec2.scrollIntoView({ block: 'start' });
    } else if (b.dataset.goto) {
      var target = document.getElementById(b.dataset.goto);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (b.dataset.audio) {
      playAudio(b.dataset.audio, b);
    } else if (b.hasAttribute('data-leaflet-print')) {
      document.body.classList.add('print-leaflet');
      window.print();
      setTimeout(function () { document.body.classList.remove('print-leaflet'); }, 500);
    } else if (b.hasAttribute('data-leaflet-download')) {
      var leaf = document.getElementById('ts-leaflet-print');
      var html = '<!doctype html><html lang="' + code + '" dir="' +
        (['ur', 'ar'].includes(code) ? 'rtl' : 'ltr') +
        '"><head><meta charset="utf-8"><title>' + esc(tr('leaflet.title')) +
        '</title><style>body{font-family:system-ui,sans-serif;max-width:700px;margin:40px auto;line-height:1.65;padding:0 20px}</style></head><body>' +
        leaf.innerHTML + '<p>' + esc(tr('shared.draft')) + '</p></body></html>';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      a.download = 'bereavement-care-leaflet-' + code + '.html';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }
  });

  render();
})();

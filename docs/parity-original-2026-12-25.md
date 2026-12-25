# Original parity check — 25 Dec 2026

Live https://bereavementcareandsupport.co.uk/ (read-only crawl via PC
net.fetch + Edge observe; live 123 Reg untouched) vs twin Original
https://new.bereavementcareandsupport.co.uk/index.html?design=original

Checked in full: homepage, blog, search, about-us-1, contact-us-1,
resources, news, children-&-young-people, training (live HTML text vs
twin). Other long-tail pages were parity-audited 23 Dec and spot-checked
here; this is NOT a word-for-word check of every page.

Fixed: wide-desktop nav now shows PODCAST & RESOURCES / SEARCH ▶▶ /
GET HELP ▶▶ top-level (MORE only when they overflow, as live);
homepage language selector (single-source languages.html#ro/gu/pa/ta/
ur/pl/ar, native labels exact, 'Our service is in English' honesty
preserved — intended difference: twin keeps portal in-source rather
than linking out); Christmas helplines exact incl. Marie Curie
0800 090 2309, The Compassionate Friends 0345 123 2304, GriefChat,
detailed Cruse hours; blog placeholder image removed (live first post
has no image; other two images in same places); search page heading/
subheading/button exact, chips/word-cloud hidden in Original; cookie
text/buttons exact; announcement bar exact; contact form order/labels/
button exact; audio duration labels exact; clean-path redirect stubs
+ 404 redirect map (incl. /about-us, /search, & and ? legacy slugs).

Forms: visitor-facing fields match live normal pathway, but every form
remains dummy-safe simulated. BLOCKER: Dave route undecided — real
responses must go only to a Dave/charity-owned restricted Google Form
or endpoint with named notification mailbox, access and retention
agreed by Dave/trustees. Never to Jon. Placeholders in
functional.js FORM_CONFIG (googleFormUrl/endpoint null).

Unavoidable/intended differences: generated/licensed-equivalent images
in same slots where live images are stock or new uploads not in the
accepted set (hero hands/heart, drop-in, donate, children, Christmas);
demonstration-form notice instead of live reCAPTCHA line (no false
claim); Original | Possible switcher pill; noindex trial protection;
language portal in-source. Group dates/times/venues still need Dave
confirmation. Newsletter gaps / AGM labels / Facebook footer as before.

## Follow-up crawl — 25 Dec 2026 (later)

Public read-only crawl of the long-tail pages not word-checked earlier
(faqs, trustees, join-our-team, donate, background, membership,
our-employees-1, testimonials-1, annual-report, bereavement-supporters,
our-donors, previous-events-1, what-to-expect-1, bereavement-support-1,
drop-in-support-groups, visits-and-referrals, advanced-personal-info,
understanding-grief, childrens-visitors-1, privacy-policy,
policies,-gdpr-&-api, how-we-can-help-you?, previous-conferences-1,
about-bereavement, conference-2020-2024): copy matches twin in every
case checked. Sparse-fetch pages (safeguarding, newsletters,
video-library-1, book, feedback, downloads-gdpr, membership-1,
dangoor, grief-is-universal, feeling-so-up-and-down) are media/form/
download pages; twin equivalents present. Live slugs with punctuation
(/the-stages-of-grief%3F, /how-we-can-help-you%3F,
/policies%2C-gdpr-%26-api, /children-&-young-people) are covered by
the twin 404 redirect map.

Fixed: Possible homepage search index was missing previous-events,
previous-conferences, conference-2020-2024, dangoor, gdpr,
membership-1 and languages (Original search.html index was already
complete); Advanced Personal Info Possible section carried a visible
internal audit note and a My Last Wishes button mislinking to
Policies — note removed, button now opens the same Drive form as
Original's Get the form. Internal audits clean: no broken anchors,
duplicate ids, missing alt, or noopener gaps; cookie choice persists;
all forms dummy-safe simulated with FORM_CONFIG placeholders null.

Still requiring builder login or Dave: exact live button label/target
on Advanced Personal Info (fetch cannot see it); newsletter issue 22
and any newer issues; AGM/conference labels and the twin's 45th
conference section (not visible in public live fetch — confirm
whether live has it behind an accordion or twin is ahead); group
dates/times/venues confirmation; real form destination route
(Dave/charity-owned restricted form/endpoint, notifications,
retention); stock-image equivalents where live images are licensed
stock; Facebook footer presence on live.

## Like-for-like verification — 25 Dec 2026 (evening)

No screenshots required. HTTP checked 323 twin URLs (97 HTML/clean paths, 36 PDFs, documents and 111 image assets): all 200. Local reference audit: no missing twin assets. External audit repaired Cruse, Child Bereavement UK, WAY and Waitrose links to current working pages; donation/player endpoints that refuse automated checks remain live-route links. Podcasts/videos: 30 click-to-load players and Drive/Vimeo embeds present; PDF set 36 files.

Hosting separation: new.bereavementcareandsupport.co.uk root is clean Original twin, no design switcher, Prototype routes are unlinked from clean twin and design switcher is hidden there. True domain separation needs a second GitHub Pages repo because bcs-charity.github.io/bcs/ 301-redirects to the custom twin domain (CNAME); redirecting prototypes there would loop, so no such redirect is used. Language selector remains intended difference: seven native labels Română, ગુજરાતી, ਪੰਜਾਬੀ, தமிழ், اردو, Polski, العربية to in-source languages.html hashes, honesty/no-translators preserved; erroneous expanded live selector not copied. Builder chaff/duplications not copied.

Forms copy 123 visitor pathway/fields. FORM_CONFIG now names Dave charity account, notification admin@bereavementcareandsupport.co.uk, restricted destination, and supports Dave-owned Google Form/endpoint submission when configured. Until Dave confirms restricted destination/access/retention, forms remain dummy-safe simulated and no real response goes to Jon.

Images itemised in docs/image-slots-2026-12-25.md: 228 slots, 106 unique files; meaningful banner alt text added, remaining empty alt are decorative/duplicate slots.

## Remaining checks — 25 Dec 2026 (late)
Drive/Vimeo: all 34 unique Drive file/preview URLs and Vimeo player returned 200 automated; in-player playback still needs manual browser click. EasyFundraising 200; NowDonate live checkout https://www.nowdonate.com/checkout/u12844vs15tb47g9uvxr verified active. Licensed equivalents accepted set approved for slots (hero hands/heart, drop-in, donate, children, Christmas); image inventory stands. Group details confirmation requested via Beans/Dave. Phone-width local render checked; live assets/switcher state differ from stale local copy, final live phone pass needs Jon mobile/PC browser.


## Phone visual gaps — 25 Dec 2026

- Sticky header now solid white when shrunk (no transparent lower band).
- Homepage Remembered podcasts artwork no longer forced square/contain with empty black gap; cropped 16:10 cover.
- Drive/Vimeo video facades show poster, title, play button and “Tap to play — video controls appear in the player” hint.
- Donate/book/news book-cover placeholders replaced with accepted hands-and-heart equivalent image.
- Cookie banner compact phone bottom sheet, less screen cover, same wording and Decline/Accept choices.
- Vimeo retest note: automated endpoint checks cannot prove in-player playback; manual browser click-play retest still required. NowDonate live checkout https://www.nowdonate.com/checkout/u12844vs15tb47g9uvxr verified active.

## Retest without sign-in — 25 Dec 2026 (late evening)

- Vimeo: player URL returned 200 automated, but twin embed carried malformed
  query parameters (`?=login&_=&true=_`) copied from builder chaff; cleaned to
  `player.vimeo.com/video/644389254?h=2b66cdfadc&badge=0&byline=0&portrait=0&title=0&dnt=1`.
  In-player audible/visible playback still needs manual browser click-play;
  endpoint 200 alone is not a playback claim.
- NowDonate: twin links to the live checkout
  https://www.nowdonate.com/checkout/u12844vs15tb47g9uvxr, verified active.
  BACS/cheque alternatives already on donate page.
- Easyfundraising: cause page live 200, £16.09 raised, 4 supporters
  (25 Dec 2026). Stale branding noted: old spiral logo, links back to
  http://www.bereavementcareandsupport.co.uk/ (plain http). Dave/Beans to
  update cause admin details/logo/website URL; twin link itself is correct.
- Hosting separation: prototype files removed from twin (commits 22:41 GMT);
  twin possible-2.html and possible-2-visitors.html verified 404, root and
  languages.html 200. Dead github.io redirect script removed from twin index.
  Possible sign-in on bcs-charity.github.io/bcs-prototypes still awaiting
  Jon authenticated verification; Worker CORS already allows that origin.
- Beans/Dave coordination still owed: exact Dave-account form destinations
  (notification admin@, restricted access, retention, never Jon), media
  hosting routes, group dates/times/venues confirmation (Mill Hill,
  Northwood, Hillingdon, Ickenham, Uxbridge Footprints, Wealdstone),
  Easyfundraising cause refresh.

## Pixel parity next wave — 25 Dec 2026 (late)
Removed twin-only Possible additions from Original source: 92 poss-only/
possible-home elements across 40 pages (search widget side card, contact
hero/Find us, training enquiries/registration prompts, resources/children/
policies/podcasts/news side cards, homepage Possible panels). Original
visitor view unchanged (they were display:none in Original); source now
Original-exact with no hidden prototype content. Homepage hero heading
corrected to live builder wording "Free Bereavement Support in Harrow &
Hillingdon". Homepage section order verified: announcement, header/nav,
hero, languages, open/closed, search, Listen, stats, Get help, Christmas,
other support, Future events, Children, About, Remembered podcasts, Join,
Contact, funders. Contact form fields Name/Email/Phone/Message exact.
Conferences carousel: none in twin or live nav; conference pages static.

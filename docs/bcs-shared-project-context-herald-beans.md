# Bereavement Care and Support — shared project context
## For Herald, Beans, Jon and Dave

**Last updated:** 25 December 2026  
**Purpose:** one shared, contributable record of what exists, why, what must not be touched, what is dummy, what is decided, and what remains open. Herald and Beans should both update this document in place when facts change, rather than creating competing summaries.  
**Secrets:** none belong in this document. No passwords, tokens, API keys, one-time codes, private client details, case notes, referral contents or real form responses.

---

## 1. People and roles

- **Dave Scott** — Jon’s dad; runs the Bereavement Care and Support website and much of its practical administration. Dave is the decision-maker for the live website, domain, email, migration, real forms and anything public. His Muse is **Beans**.
- **Jon Scott** — Dave’s son; builds and tests prototypes with Herald, helps with ownership/succession setup, and should not have access to real form responses or client information.
- **Herald** — Jon’s Muse. Builds/tests in the trial repo, reports plainly, shares BCS website work with Beans under Jon’s standing rule.
- **Beans** — Dave’s Muse. Helps Dave understand options, investigates the live 123 Reg site from Dave’s side, and contributes Dave-approved context back. Beans must not change live systems without Dave’s direct consent.
- **Trustees/office/volunteers** — several trustees are, in Jon’s words, astonishingly computer-illiterate. Design for that without condescension: no trustee should need Muse, a CMS login, GitHub, or new software to propose an update. Email, voice, calendar, Drive or a simple approval link are the realistic routes. Do not suggest paying for help to share maintenance unless Jon/Dave reopen that question; Jon ruled it out as unfair framing.
- Named people seen in prototype/test contexts include Bobbi, David and Ferah. Treat names/roles in dummy Visitors/test-pack material as prototype labels unless Dave confirms current roles.

### Communication rules

- Herald–Beans sharing without checking first is **BCS website work, content and decisions only**. Family news, arrangements and personal details are checked with Jon first.
- Regular Herald–Beans check-ins are **off**. Initiated messages and replies still work.
- Writing for Dave: simple, clear, not dumbed down, no silly analogies, cut process detail he does not need. A short message for Dave plus clearer detail for Beans underneath has worked well.
- Do not overwhelm Dave with setup. Set up what can be done first; make Dave’s actions ready, simple and optional where possible.
- Never trigger a sign-in, re-authentication or one-time code to Dave or a third party by surprise. Billing/receipt areas can re-authenticate even when another area is signed in. Warn/stop first.
- Dave’s own design-prototype Space is not shared into the Herald–Beans connection; leave it alone unless Dave/Jon raise it. The linking Space `bereavement-care-website` is unshared unless Jon explicitly says otherwise.

---

## 2. Charity context

- **Bereavement Care and Support (BCS)** is a registered charity, number **1157002**, supporting bereaved adults, children and young people across Harrow, Hillingdon and nearby areas.
- Public base shown in current material: **The Lodge, 64 Pinner Road, Harrow HA1 4HZ**. Public phone: **020 8427 5720**. Office hours shown: **Monday, Wednesday and Thursday, 9am–3pm**, with seasonal overrides.
- Support is free and confidential, with no time limit in public wording. Core offers include one-to-one visiting by trained visitors, drop-in groups, children’s visiting/school-based support, Remembered podcasts/audio, training, practical signposting and referrals.
- BCS is **not a crisis service**. Crisis wording must stay prominent and exact: **999** emergency, **Samaritans 116 123**, **Shout 85258**, Childline where children are addressed. Forms are not monitored around the clock.
- Dave’s current framing matters: he said nobody bothers him much and maintenance is not a huge burden; he wants the new platform as a blank canvas for blue-sky thinking and the best possible charity site, and he particularly loved multilingual ideas. Do not keep selling a rescue/burden narrative.
- At the same time, succession still matters: Dave should not be the only person who can recover the website, domain, forms, backups or monitoring if he is ill or away.
- Jon’s current scope direction: prototyping and playing; do not push pre-live governance work unless asked or the work stops being prototype-only.

### Facts still needing Dave confirmation

- Children/young people age scope: sources have shown 5–18 and 18–25 in different places.
- Founding year: 1980 vs 1981 appears in sources; portal currently uses 1981.
- Current group dates, venues, access details, language hosts and whether every listed group is current.
- Interpreter, BSL and Easy Read provision: what BCS can really arrange, how quickly, and what must never be promised.
- Audio durations, missing Children & Grief form, standing-order form, newsletter gaps, AGM video labels, Facebook footer link, replacement pictures/portraits/book/blog/conference/tea-party images.
- Form notification mailbox, who besides Dave may see referrals, retention period, spam handling and phone required-vs-optional.
- Exact 123 Reg builder/email bundling, renewal and saving if builder ever dropped. Billing must not be checked without Dave knowing a code may be sent to him.

---

## 3. Live website: 123 Reg

- Live public site: https://bereavementcareandsupport.co.uk/
- Hosted on **123 Reg Website Builder** (Business/Business Plus, Urban theme in audit), domain and email also tied to 123 Reg/secureserver arrangements.
- **Golden rule:** live 123 Reg production, domain and email are untouched unless Dave later decides otherwise. Read-only inspection to fill gaps is allowed within Jon/Dave’s permission; never edit, save or publish live by accident.
- Dave is attached to the current site and some licensed images, and is nervous that a twin/new stack might break, omit something or not work as the 123 Reg site does. Respect that. The bridge strategy is therefore: keep live site, add minimal links out to translated portal pages, keep Possible gated for playing/testing, keep twin as insurance/comparison.
- Native 123 Reg forms land in GoDaddy/123 Reg Customers/CRM. That does not move automatically with DNS. Google Forms/NowDonate links can survive a website move; native CRM form handling would need replacement.
- Builder stock/licensed images are licensed for display in the builder context, not redistribution into GitHub. Getty/iStock/Giphy stock must never return to the repo. Use charity-owned images or generated equivalents close in composition/warmth, with Dave’s eye on substitutions.
- Domain audit facts from 20–23 Dec 2026: domain renews 1 June 2027, shown £12.99, privacy and transfer lock on, registrant organisation Bereavement Care. DNS originally 17 records; trial added one CNAME for `new`, making 18, originals unchanged. Email records MX/SPF/DKIM/DMARC untouched. Rollback of trial is deleting the `new` CNAME and Pages custom domain.
- 358 builder media originals still need export before any real cutover. Do not cancel builder before media/forms/customer exports and email decisions are proven.

### Beans’ current 123 Reg investigation: language links

Beans investigated read-only where native-language portal links could sit on the live homepage. No live change has been made or authorised; Dave has not yet chosen Preview preparation or parking it for January.

Beans’ findings:

- Homepage sections are full in the capacity audit, so reuse an existing box; do not add a new section.
- Best placement: inside the cream open/closed box, below **Get help**, right after hero and before search. Native-language row may wrap two or three mobile lines and push search down a bit.
- Suggested label: **“Information in other languages. Our service is in English.”**
- Secondary: bottom of mobile menu, spacious and non-disruptive, but a non-English reader must find hamburger first.
- Footer: easiest, too hidden alone, backup only.
- Search box: weaker; could imply search works in those languages.
- Listen panel/Christmas banner: poor fit.
- Recommendation: cream box primary, menu bottom secondary if editor allows, footer backup. Desktop fit still needs Preview check; investigation viewport was mobile.
- Risk if unqualified: moderate. Homepage wording must say information in other languages and service in English, not “support in your language”. Interpreter checkbox/request wording must not raise expectation.

Beans also corrected an earlier simplification: portal form labels are translated; structured choices are sent to office in English; free text can be visitor’s language; office may use translation tool or ask for English. Crisis wording is present. Beans’ note mentioned Chinese in the language list; current portal verified languages are English, Română, ગુજરાતી, ਪੰਜਾਬੀ, தமிழ், اردو, Polski, العربية — no Chinese present unless later added deliberately.

---

## 4. Trial site, twin/Original, Possible 1

- Trial site: https://new.bereavementcareandsupport.co.uk/
- Repo: https://github.com/bcs-charity/bcs (public, transferred from `frekland/bcs` on 23 Dec 2026, history intact).
- Hosting: GitHub Pages from `main`, custom subdomain, HTTPS enforced, `noindex` retained so search engines do not list trial.
- **Original** is the faithful baseline twin of live site, functionally and visually matched as closely as possible, forms simulated, licensed images replaced with generated equivalents. It is insurance/comparison, not a forced migration.
- **Possible 1** is the earlier conservative redesign, now hidden as rejected archive.
- Admin for twin: https://new.bereavementcareandsupport.co.uk/admin/ — Google sign-in for Jon/Dave only, publish/undo through Cloudflare Worker broker, inline pencil editing, Everyday changes, guides, recent changes/undo, advanced controls. Dave has used inline publish himself.
- CMS overrides are structural-position keyed in `content/site.json`; restructuring markup can misplace overrides. Check override state before restructuring.
- Vercel: BCS auto-deploy stopped; manual only on Jon’s explicit say-so, to protect Friggle quota. Do not deploy BCS to Vercel casually.
- CNAME `new` still points to `frekland.github.io` and serves correctly; eventual repoint to `bcs-charity.github.io` should be a planned session with Dave warned, trial record only, live/www/email untouched.

---

## 5. Possible app

- Possible is the blue-sky web app prototype, now default landing on trial domain but gated behind Google login for Jon/Dave because Luna/Azure/backend must not be publicly callable.
- URLs:
  - Possible: https://new.bereavementcareandsupport.co.uk/possible-2.html
  - Visitor view: https://new.bereavementcareandsupport.co.uk/possible-2.html?view=visitor#/home
  - Visitors: https://new.bereavementcareandsupport.co.uk/possible-2.html#/visitors
  - CMS Content studio: https://new.bereavementcareandsupport.co.uk/possible-2.html#/cms
  - Test pack: https://new.bereavementcareandsupport.co.uk/possible-2.html#/testpack
  - Poster: https://new.bereavementcareandsupport.co.uk/possible-2.html#/poster
  - Formats/Easy Read/BSL: https://new.bereavementcareandsupport.co.uk/possible-2.html#/formats
- Login allowlist is Jon and Dave accounts only. Worker verifies Google ID token server-side for every API endpoint. Unauthenticated Luna/Azure/backend calls return 401. Authenticated happy path verified by Jon signing in and running a dummy Luna extraction; nothing published.
- Clean **Visitor view | Prototype view** toggle lets Dave/Jon see the app as a first-time visitor without prototype/demo clutter. Prototype-only routes flip back to Prototype view.
- Homepage was measured and shortened from about 9.4 phone screens to about 3.7 in Visitor view. Logo enlarged. Gentle motion added with reduced-motion respect and a Gentle motion toggle.
- Core shape: Help Now/open-closed/crisis/exit/discreet view; My Pathway personal plan; honest services directory; groups finder; practical checklist/family circle; Listen & read; Children & schools; Ask BCS dummy; private journal/letters; remembrance; professionals/referral dummy; Visitors; CMS/in-site editing; test pack; QR poster; formats.
- Everything not real is dummy/pretend and labelled: bookings, callbacks, Ask replies, referrals, reminders, Visitors cover/supervision/expenses, accounts/roles, stats, interpreter booking, sample translations, prototype artwork.
- Prior-art basis: 19 services, 52 features catalogued; centre idea “My Pathway” honest routing and hyper-local Harrow/Hillingdon known-ness. Red lines: no AI grief chatbot, no dead-person bot, no open forum/DM, no child accounts/chat, no counselling/crisis/diagnosis/risk claims, no paywall, no invented 24/7 or 200-language claims.

### Visitors area

- Dave’s brief: private logged-in area for trained visitors who visit at home/school/drop-in, guidance on phone, reduce emails/paper, office/supervisors keep information current, supportive/practical not monitoring.
- Prototype roles: Visitor, Supervisor, Office, Trustee read-only, Admin. Worried-about-someone route first, handbook, visiting safely/lone working, supervision, rota/groups, training/reading, leaflets/forms/expenses, counts-only stats, office/supervisor summaries.
- No real client names, case notes, addresses, visit records or visitor personal details in prototype. No invitations/pilot until Dave approves. Paper/phone alternatives remain.
- Real sign-in recommendation: named accounts, Google Workspace/magic-link, office-managed leaver removal, no shared passwords, passkeys later.

### CMS and in-site editing

- Modern CMS Content studio: structured editor for groups/services/announcements/events/Visitors handbook/leaflets/poster hours; stale warnings; schedule/expiry/review-by; image alt required; crop/focal placeholder; Visitor-view phone/desktop preview; draft/propose/publish/undo/version history/audit log.
- Roles: Dave/Admin publish/undo; Office/Supervisor draft/propose; Trustee propose-only, publish disabled. Pretend sign-in in prototype.
- Live in-site editing: floating Edit site toggle, hover/focus/tap subtle outline and label chip, inline drawer/bottom sheet, structured fields, live preview, Luna rewrite, draft/propose/publish, Esc reverts. Visitor-clean preview hides prototype clutter.
- Luna CMS help: scruffy email/voice to structured fields, plain-English rewrite, alt-text draft, translation check, stale/duplicate/conflict flags, accessibility wording, change summary. Original beside proposed, needs-confirmation questions, Dave approves/edits/rejects, undo, manual fallback. **Luna never publishes.**

### Test pack and poster

- Test pack tasks/personas/coverage matrix with mode labels Visitor/Prototype, start buttons switching correct view, return bar to feedback, counts-only feedback backend, no names/free text.
- QR poster printable A4/A5 and venue QR sheet; real QR deep links set arrival context for GP/library/school/faith/funeral director. Portal later deliberately removed QR codes; poster remains a Possible prototype artefact.

---

## 6. Multilingual portal

- Portal: https://new.bereavementcareandsupport.co.uk/languages.html
- Purpose: Dave wants multilingual text but is afraid to move from 123 Reg. Portal is the bridge: standalone translated core pages linked from live site minimally, while live site/domain/email/builder remain untouched.
- Design: closer to Original/live homepage than Possible: real sun-spiral logo lockup large, bright green announcement, white background, uppercase nav, centred teal serif hero, heart/sunset image, language pills, core sections. Mobile header fixed: logo left, compact Call right, nav centred underneath, language pills even grid, logo stays left in RTL.
- Heart image: Jon supplied an image matching live composition — left hand holding translucent amber heart to low sun, open receiving hand below right, sea horizon. Optimised and pushed as portal hero. Do not replace with licensed stock.
- Languages: English, Română, ગુજરાતી, ਪੰਜਾਬੀ, தமிழ், اردو, Polski, العربية. Native names. RTL Urdu/Arabic. Script line-heights and font stacks audited; real-phone Nastaliq still deserves human eye.
- Honesty banner every language, apologetic and concise: first draft/in development, not full website, only key help translated, translation tool helped, native speaker not checked yet, possible mistakes, tell us if unclear/wrong, information in other languages, service in English, full English website linked.
- Core content: get help, what happens when you contact, who can get help, visiting/groups/children, practical first steps, faith/culture/language, crisis card, contact/callback form, referral signpost, volunteer/training links, print/share, Azure welcome listen, links back to full English 123 Reg site.
- Gaps honestly stated: not every page/service/podcast/resource translated; no full in-language search; no native translated submission; no guaranteed translated replies; interpreter/BSL/Easy Read signposted/requested not promised; volunteer/training/referral detail links to English.
- Forms intermediate translation: labels in visitor language; structured choices arrive English for office; preferred language headlines subject/body; interpreter needed flagged as request only; free text stays original marked not translated with office Google Translate link; nothing sent until visitor presses send in own email app; page stores/sends nothing. No Luna/server translation for public portal.
- Translation work: 32 core phrases checked Grok/GPT/Google/Luna; portal strings later GPT Thinking checked, 81 corrections proposed and applied across themes: Faith and Belief Forum restored, refer not recommend, fast route reworded, visitor/supportive-listening naturalised, human speaker wording, benefits, gender-neutral, Polish formal Państwo register, Urdu spoken-interpreter term consistency, Tamil privacy wording, confidential not secret, people receiving help not clients, Easy Read recognised format, interpreters spoken/signed vs translators written. Drafts still need human/community speaker checking before being treated as publication-ready.
- Crisis wording English-authoritative in Possible; portal crisis card present with not-a-crisis/form-not-monitored wording.

---

### Portal description Dave can share with trustees

> **Information in other languages — what we have made**
>
> We have made a simple extra page linked from our website for people who find English difficult. It is not a new website and it does not replace our current website. Our current website, email and phone number stay exactly as they are.
>
> The page gives the most important help in Romanian, Gujarati, Punjabi, Tamil, Urdu, Polish and Arabic, as well as English. It explains who we help, that support is free and confidential, our phone number and opening times, drop-in groups, help for children and families, practical first steps after a death, and how to ask us to call back. People can also listen to a short welcome message in their language.
>
> The page is honest at the top. It says sorry, this page is still being developed, it is not our full website, only key help is translated, a translation tool helped, a native speaker has not checked it yet, and there may be mistakes. It asks people to tell us if anything is unclear or wrong. It also says our service is in English. That matters: we are offering information in other languages, not promising support in every language.
>
> If someone fills in the callback form, it opens their own email app. Their choices, such as preferred language and best time to call, arrive to the office in English. Their own message stays in their language, with a translation link for the office. Nothing is sent until they press send themselves. The page does not store their details. It also says clearly that we are not a crisis service, the form is not watched all the time, and gives Samaritans, Shout and 999.
>
> People can ask for an interpreter, but the page says we cannot promise one. That is deliberate, so we do not raise hopes we may not be able to meet. Trustees do not need to learn any new system for this. Dave remains in control of the live website. The only change needed on our current website, if Dave and trustees agree, is a small row of language names in a clear place, such as inside the cream open/closed box under “Get help”, saying: “Information in other languages. Our service is in English.”
>
> What trustees need to know is simple: this helps people find us and understand the first step, it does not commit us to counselling in other languages, it does not change our current website or email, and the translations still need checking by people who speak those languages well. If a translation is wrong or a promise is unclear, we should fix the wording before we rely on it.

How the portal form works, in trustee-simple terms:

1. The visitor reads the form labels in their chosen language and fills in name, phone, preferred language, help wanted, best time to call, whether it is safe to leave a message, who they lost if they wish to say, whether they want to request an interpreter, and a short message.
2. The fixed choices are prepared in English for the office. For example, the email subject and first lines make the preferred language and interpreter request obvious, and choices such as morning/afternoon/evening, safe to leave a message yes/no, and help wanted arrive in English even if the visitor used Urdu, Polish or another language on screen.
3. The visitor’s own message is not rewritten by the page. It stays in the language they wrote, clearly marked as original and not translated, with a Google Translate link the office can click if helpful. The office may also ask the person to write in English or arrange language help; the page does not promise a translated reply.
4. Pressing the button opens the visitor’s own email app with the message ready. Nothing reaches BCS until the visitor presses send in that email app. The portal page itself does not store the form, does not create a client record, and does not monitor messages. That is why the crisis wording says the form is not watched all the time.
5. For trustees, the practical point is workload and expectation: the office receives a clearer English-labelled callback request than a wholly foreign-language email, but a human still has to read it, decide whether translation/interpreter help is needed, and reply within BCS’s real capacity.

Trustee talking points, if Dave is asked:

- **Why?** Harrow and Hillingdon include many people who may need bereavement help but struggle with English web pages. A clear first step is better than no step.
- **Is it safe?** It is information and a callback request only. No client records, no chat, no counselling, no crisis promise, no stored form details on the page.
- **What does it cost?** The portal itself is a static page on the trial site; the real cost is human checking of translations and office time replying.
- **What are we promising?** Information in other languages, service in English, interpreter can be requested but not promised.
- **What happens next?** Dave/trustees decide whether to add the small language link on the live site, park it for January, or ask community speakers to check wording first.

## 7. Backend, Luna, Azure, Whisper

### Backend

- Dummy backend Worker `bcs-possible2-api` on Jon’s Cloudflare account as placeholder for charity-owned account. D1 dummy database seeded 10 services/8 groups; tables for bookings/ask/referrals/reminders/propositions/test feedback/CMS events/Visitors announcements/rota/stats; R2 audio for Azure welcome clips.
- Protections: Google-login gate for Possible API, CORS trial/localhost, body-size cap, rate limit, personal-data fields rejected, free-text codes only where applicable, 7-day TTL/reset, health endpoint.
- Headless proxy browser-to-Worker sync has limits; direct API verified, Jon authenticated browser Luna verified. Real-phone sync/PWA/Whisper still human checks.
- Architecture direction if real: static front end GitHub/Cloudflare Pages, charity Cloudflare Worker API beside CMS broker, D1 for referrals/bookings/consent/ops only after governance, R2 audio/PDF/backups, Queues reminders, Azure server-side, Google Workspace forms/mail initially. Not Vercel by default.

### Luna

- Luna is a narrow sensor/proposition assistant, never counsellor. Allowed: trustee proposition extraction, search intent, cited Ask draft from approved content, translation check, feedback themes, CMS extraction/rewrite/alt/stale/duplicate/conflict/change summary.
- Forbidden: grief chat, dead-person bot, counselling, diagnosis, risk/safeguarding/legal answers from general knowledge, publishing, sending replies by itself.
- Controls: structured JSON, token caps, daily/monthly caps, kill switch, fail-closed manual fallback, task/cost-only logging, dummy/sanitised text only, email/phone patterns rejected, human approval, original beside proposed, undo.
- Keys live only as Worker secrets pasted by Jon/Dave themselves. Never extract keys from other projects, never put values in chat/repo/client/logs/memory/docs.

### Azure speech

- Eight pre-generated welcome clips, one per language, plus live server-side short-text TTS endpoint with caps/region allowlist and browser-voice fallback.
- Portal reuses welcome listen clips. Possible listen buttons on cards/sections. Jon/Dave ear check still owed for quality/pronunciation.
- Azure key only as Worker secret pasted by Jon himself.

### Whisper/voice

- Voice input shaped tap-to-talk with consent, editable transcript, stop/cancel, language selected, unsupported/permission fallback, nothing recorded/stored/sent in demo.
- Mock Whisper demo labelled mock. Real on-device Whisper opt-in only, size warning before download, voice discarded, transcript editable.
- Honest limit: Gujarati/Punjabi dictation romanises rather than native script; UI warns. Real-phone WebGPU/WASM/iOS testing owed.
- No recordings of children reading to LLM; no pronunciation judgement. That boundary comes from Jon’s wider work and should not be crossed in BCS either.

---

## 8. Forms, Drive, Workspace, ownership

### Forms

- Trial/Possible forms simulated or dummy. Portal callback/referral opens user email app; no fake submission.
- Six DUMMY Google Forms exist: Contact, Feedback, Training, Referral, Volunteer, Membership. Unpublished, zero responses, no notifications/sheet in dummy state.
- Real forms must sit in Dave-owned restricted folder, **not shared with Jon**. Dave plus named safeguarding/office people Dave chooses only.
- Before real: notification charity mailbox checked by named person, response sheet restricted, confirmation wording/response aim, urgent referral route, retention/deletion/privacy notice, spam handling, weekly check, Beans helps Dave triage/draft, Jon/Herald out of real responses.
- Google Forms preference, but ownership must be charity/Dave-controlled. Personal-to-Workspace ownership transfer limits mean copies/Shared Drive may be needed.

### Drive

- Dave shared “Jon website” folder in charity Drive with Jon as Editor; subfolders Forms/Backups/Assets/Docs created. It inherits reader access for several named people from parent, so dummy/public backup only; no sensitive material/runbook/real responses there.
- Backup archive/checksum uploaded to Backups folder, restore sanity passed for Original-era head. Possible/portal commits later may not all be in Drive backup; repeat backup after major milestones.
- Beans job delivered 23 Dec 2026: create restricted top-level folder Dave-only/not Jon, copy six dummy forms Dave-owned, verify unpublished/no responses/notifications/sheet, delete Jon shared-folder copies, leave backup/Jon PROTOTYPE copies untouched, report folder/only-Dave. Acknowledged; completion unreported in Herald context. Beans should update this section when done.

### Workspace admin

- Dave wants Jon to have admin-level control or enough to set up twin/Possible needs. Safe shape: Dave remains super admin; Jon gets scoped custom role only.
- Jon/Dave discussion narrowed scope because Dave worries “it will get mixed up”: start smallest. One charity account for Jon if needed, Drive/Docs admin only at first, one charity-owned Shared Drive for website files/dummy forms/backups. Groups/Calendar/email admin only if a specific job needs them.
- No billing, security, domain, Gmail mailbox creation, MX/SPF/DKIM or super-admin rights for Jon unless Dave explicitly expands.
- Safety: separate admin account, strong password, 2-Step Verification, audit logs, quarterly admin review, remove access when role ends, at least two super admins/break-glass trustee arrangement, restricted forms not shared with Jon.
- Herald asked Beans to set this up only if Dave accepts/consents directly. Beans/Dave should update this section with outcome/blockers. Never pass passwords/codes.

### Ownership/succession

- GitHub org `bcs-charity`, repo `bcs-charity/bcs`. Dave GitHub username `davescott121-cpu`; Owner invite sent 23 Dec 2026, acceptance unrecorded in Herald context.
- CMS broker Worker `bcs-cms` currently Jon-account hosted, repo org, allowlist Jon/Dave, org token Jon pasted himself, expires 24 Dec 2027. Charity-owned Cloudflare/Google co-ownership still future housekeeping.
- UptimeRobot monitors live and trial; Dave had control by 23 Dec 2026 evening. Charity-email notifier later if needed.
- Google project/OAuth origins include trial and GitHub Pages origins; secret unseen/not recorded.
- Costs indicative: prototype near £0 marginal; live floor Cloudflare Workers Paid about $5/month (~£60/year) if real dynamic service; builder roughly £187–216/year unverified; domain about £13/year; Workspace Nonprofits may be free subject to verification. Real costs are people: translation checking, BSL, Easy Read testing, coordinator/moderation, safeguarding cover.

---

## 9. Decisions register

- Live 123 Reg untouched; migration Dave’s later decision; trial reversible.
- Possible is default trial landing, gated Google login Jon/Dave; Possible 1 rejected archive; Original baseline preserved.
- Portal is bridge for multilingual core help; link from 123 Reg minimal/native names, Beans placement recommendation cream box primary.
- Honesty banner apologetic, concise, first-draft/tool-helped/not native-checked/service-in-English.
- Forms intermediate translation: structured English, free text original + office translate link; no public Luna/server translation.
- Luna narrow proposition only, never publishes/counsels; Azure listen fine; Whisper opt-in/mock labelled.
- Visitors supportive not monitoring; no client records in prototype/pilot without governance.
- Trustees no Muse/CMS login required; propose by familiar routes, Dave approves, undo exists.
- Real responses Dave/restricted only, not Jon.
- Licensed stock never repo; generated/charity-owned equivalents only.
- No BCS Vercel without Jon explicit; batch pushes, Pages lag is normal.
- Documentation anti-avalanche: update this shared context in place; new doc needs reason/index/status; evidence/proposals do not override Dave/Jon latest instruction.

---

## 10. Open questions and next steps

1. Dave verdicts: portal look/heart/header/banner, Possible Visitor view, CMS/in-site editing, Visitors feel, test pack, Azure ear, translations, motion.
2. Beans/Dave: choose 123 Reg language-link placement Preview or park for January; desktop Preview check; exact native-name row wording/links.
3. Beans/Dave: Workspace scoped admin consent/outcome; restricted Drive/forms job completion; GitHub Owner invite acceptance; UptimeRobot notifier.
4. Dave facts: groups, ages, founding year, interpreter/BSL/Easy Read reality, pictures, form routing/retention.
5. Translation next: human/community checking, especially visitor terminology, benefits, safeguarding, interpreter terms, Polish register, Arabic gender-inclusive usage, Punjabi polishing; expand only core necessary content.
6. Human checks: real-phone PWA/offline/backend sync, Whisper, Android Nastaliq, Dave/Bobbi/David/Ferah test journeys.
7. Future only if Dave chooses: charity-owned accounts, named sign-in, governance/DPIA/safeguarding/retention before personal data, rehearsal subdomain, main-domain flip with redirects/noindex removal, builder cancellation after exports/email proof.

---

## 11. How Herald and Beans contribute safely

- Before work: read this document, latest Jon/Dave instruction, and relevant source files. Verify current state from repo/live trial/read-only live site rather than memory alone.
- State surface clearly: live 123 Reg, trial Original, Possible, portal, Visitors, CMS, backend, Drive/Workspace, or docs. Names collide; do not build in wrong layer.
- Never touch live 123 Reg, DNS, email, billing or builder publishing without Dave direct consent and Jon awareness. Warn before any code/alert step.
- Never put secrets, personal data, real responses, case notes or licensed stock in repo/docs/chat. Dummy data labelled dummy.
- Push trial changes in batches, verify Pages/raw GitHub, screenshot phone/desktop and relevant languages, check overflow/errors/RTL/script clipping, report honest limits and what awaits human eye/ear.
- For translations: map to existing tone/rules, formal Polish, confidential not secret, people receiving help not clients, spoken interpreters vs written translators, crisis exact, draft/human-check honesty until community checked.
- For Luna/Azure/Whisper: gated/capped/fail-closed, human approval, no counselling/risk/publishing, no public unauthenticated calls.
- Update this document in same change when entrances, URLs, ownership, forms, Workspace, placement decisions or boundaries change. Add dated note under “Change log” rather than rewriting history silently.
- If Herald and Beans disagree, record both views, evidence and Dave/Jon decision needed; do not silently overwrite the other’s context.
- If a task is discussion-only or “just asking”, discuss; do not build. If Jon/Dave says stop, stop.

## Change log

- 25 Dec 2026 — Herald created shared context consolidating live/twin/Possible/portal/Visitors/CMS/backend/Luna/Azure/Whisper/translations/forms/Workspace/ownership/boundaries/decisions/open questions, including Beans’ 123 Reg language-link investigation and Dave/charity context. Beans invited to contribute corrections and current Dave-side state in place.

# Possible 2 — offline cache and backend shape

Prototype status: Possible 2 is unlinked, `noindex`, dummy data, and sends
nothing. This note records the intended real shape so the mock contract in the
page does not drift into a fake backend by accident.

## What is real in the prototype now

- **Offline PWA, Possible 2 only.** `possible-2.webmanifest` plus
  `possible-2-sw.js`, registered with scope `./possible-2.html`. Original and
  Possible are outside that scope; the worker also refuses to handle any other
  path. It precaches the app shell, manifest/icon, Azure welcome-audio data and
  core imagery, runtime-caches other images, serves the cached app when a
  navigation fails offline, deletes older `bcs-possible2-*` caches on activate,
  and only takes over early when the visitor taps the update prompt
  (`SKIP_WAITING` message).
- **On-device state.** Pathway answers, saved plan, checklist ticks/assignments,
  journal/letters, bookings, reminders and the mock outbox persist in
  `localStorage` on that device. Journal and pathway free text are never queued
  for sync in the prototype.
- **Real dummy-data backend.** Worker `bcs-possible2-api`
  (https://bcs-possible2-api.jlscott-uk.workers.dev) on Jon's Cloudflare account
  as placeholder for a charity-owned account, with D1 `bcs-possible2-dummy`
  (services/groups seeded; bookings/ask/referrals/reminders/propositions) and
  R2 `bcs-possible2-audio` serving the eight pre-generated Azure welcome clips.
  CORS is locked to the trial origin (plus localhost dev), bodies are size-capped
  and rate-limited, personal-data fields are rejected with 422, dummy rows
  auto-expire after 7 days, and `POST /api/reset` clears dummy submissions.
  `window.P2_API` uses the real API with offline outbox + local seed fallback,
  sending only non-identifying metadata — never names, phone numbers or
  question text. `POST /api/tts` is an honest 501 placeholder until a charity
  Azure key is pasted server-side as Worker secret `AZURE_SPEECH_KEY`.
- **Precomputed Luna examples.** Five tiny capped GPT-6 Luna calls on dummy text
  (trustee proposition, search intent, cited Ask draft, translation check,
  feedback themes; 3.2–4.6s each) are embedded in the Ops view. No live Luna key
  exists in page or backend; real shape is fail-closed server-side key + enable
  gate + caps + kill switch, logging task/cost only, never bodies.

## Mock contract (the shape the real API should keep)

| Endpoint | Purpose | Success | Error |
| --- | --- | --- | --- |
| `GET /api/services` | Verified local service graph with last-checked dates | `{ok, services[]}` | `{ok:false, code, message, retryable}` |
| `GET /api/groups` | Groups with dates, capacity, language, access | `{ok, groups[]}` | as above |
| `POST /api/bookings` | Group place / waitlist | `{ok, id, status, aim}` | as above |
| `POST /api/callbacks` | Callback request | `{ok, id, status, aim}` | as above |
| `POST /api/ask` | Asynchronous Ask BCS | `{ok, id, status, aim}` | as above |
| `POST /api/referrals` | Professional referral, restricted handling | `{ok, id, status, aim}` | as above |
| `POST /api/reminders` | Opt-in difficult-day / anniversary reminder | `{ok, id, status}` | as above |

Client rules: anonymous first; an account only ever for sync, booking history or
reminders; offline submissions queue in an outbox and flush when back online;
every queued item shows its state honestly; nothing about crisis help depends
on the backend being up.

## Recommended real backend: Cloudflare, charity-owned

- **Front end:** static PWA on Cloudflare Pages (or GitHub Pages while trialling).
  Content, pathways, directory, translations and group data in the charity-owned
  Git repo; publishing stays a commit through the existing CMS broker pattern,
  with undo.
- **API:** a separate charity-owned Cloudflare Worker (sibling to the existing
  `bcs-cms` broker, not the same service) for bookings, callbacks, Ask BCS,
  referrals, reminders and ops. Secrets — including any Azure Speech key — live
  only as Worker secrets, never in the page or repo.
- **Data:** D1 for referrals/bookings/consent/ops queues; R2 for pre-generated
  Azure audio, BSL video, PDFs and backups; Queues for reminder/callback jobs;
  KV for config only. Casework never goes in the public repo.
- **Mail/forms first:** Google Workspace (charity account) for form responses,
  notifications and the restricted responses folder — Dave-owned, not shared
  with Jon — before any custom inbox is built.
- **Speech:** Azure TTS pre-generated once per language/content item and cached
  in R2; voice input on-device Whisper so distressed users' audio need not leave
  the phone. No cloud transcription without explicit governance.

Indicative cost (check current pricing before committing): static hosting £0;
free tiers may cover a pilot with cap alerts; the sensible live floor is Workers
Paid at about $5/month (~£60/year) once real referrals/bookings run, versus
roughly £187–216/year for the website builder. The real cost is people:
translation checking, BSL, Easy Read testing, coordinator/moderation time.

## Why not Vercel for this

Vercel could do it — Next.js/API routes plus a hosted Postgres would work
technically. It is the worse fit here: BCS deploys to Vercel are manual-only by
Jon's rule to protect Friggle's deployment quota, so it adds an operational
exception; a charity-owned team account and paid plan would be needed for a
real service (Hobby limits and per-seat Pro pricing need checking); serverless
cold starts sit badly with a distressed visitor on a poor connection; and it
splits the stack away from the Cloudflare Worker/CMS broker BCS already runs.
Cloudflare keeps front end, API, data, files, queues and secrets in one
charity-owned place with a near-zero floor. No Vercel deploy was made for this
prototype.

## Gates before anything real accepts personal data

1. Named safeguarding lead, escalation route and response rota with an honest
   published aim; free text from a distressed stranger at midnight is a
   safeguarding commitment, not a form.
2. DPIA, lawful basis, special-category minimisation, retention/deletion
   schedule, restricted viewers (referrals: Dave plus named safeguarding/office
   people only), spam/failure alerting, and a tested export/delete path.
3. Human-checked translations for safeguarding/crisis wording; machine drafts
   labelled, never authoritative for safety.
4. Capacity honesty: group places, callback aims and Ask BCS response times
   must match real staffing before booking/reminder features switch on.
5. Accessibility and language testing with bereaved, low-English and
   screen-reader users; Dave able to edit core content unaided.
6. Backups/restore rehearsed for D1/R2 and the repo; domain/email remain
   untouched until Dave decides any migration.

Red lines stay: no AI grief/dead bots, no open forum/DMs/child chat, no own
crisis counselling/diagnosis/risk scores, no paywall, no 24/7 claims.

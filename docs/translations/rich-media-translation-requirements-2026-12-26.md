# Rich-media translation requirements — itemised 26 Dec 2026

Status: itemised only, not built. Jon's order: text translations first
(done, consolidated `3edc9b7`, surfaces built 26 Dec), rich media next as a
separate token-heavy list, Azure audio from completed text at the same time
(done for text surfaces). Languages: Romanian, Gujarati, Punjabi, Tamil,
Urdu, Polish, Arabic (+ English source). All draft native-unchecked until
native-speaker check. Human support is in English; no translators promised
in any medium. Crisis wording English-authoritative in every medium.

## 1. Existing live-site audio (Listen)
- Two existing live-site audio files into seven languages (Dave via Beans,
  25 Dec). Needs: confirm which two files, English transcripts/scripts,
  voice choice per language (Azure voices used for text surfaces:
  en-GB-SoniaNeural, ro-RO-AlinaNeural, gu-IN-DhwaniNeural,
  pa-IN-VaaniNeural, ta-IN-PallaviNeural, ur-PK-UzmaNeural,
  pl-PL-ZofiaNeural, ar-EG-SalmaNeural), script translation pass
  (GPT Thinking + Google Translate consolidation, same as text),
  Azure generation, draft label, no autoplay, playback test.
  Token cost driver: transcript length x7.
- Christmas audio, homepage audios, Remembered podcast clips, John Spencer
  clips: decide per item whether translation is wanted at all; podcast
  back-catalogue translation is large and probably out of scope — needs
  Dave/Jon decision, not assumed.
- Portal welcome audio (`assets/audio-p2-data.js` is referenced by
  languages.html but absent from the repo — welcome button currently has
  no audio file behind it; restore or replace as part of this item).

## 2. Video
- Video Library / Get Help introduction video(s): captions/subtitles in
  seven languages (WebVTT per language), translated title/description,
  poster text check. Needs English caption transcript first.
- Vimeo embed `644389254` and Drive/YouTube players: caption track upload
  depends on account ownership (external media ownership item); burned-in
  captions would need re-render — decide soft captions only.
- Any future knowledge-pack video version: script from consolidated text,
  Azure voiceover, captions, calm drawings (see 4).

## 3. Leaflet / print rich media
- A4 PDF leaflet per language (text shell built 26 Dec; PDF generation,
  large-print variant, QR code image to portal, print stylesheet proof).
- QR poster for venues (Possible prototype has one; portal version needs
  translated poster text + QR).
- Fonts: embed/check Gujarati, Punjabi (Gurmukhi), Tamil, Urdu (Nastaliq),
  Arabic shaping in PDF generation — main technical risk.

## 4. Knowledge-pack rich media
- Warm multicultural calm drawings in the style of the live children
  support drawings: illustration set, alt text in seven languages,
  no text baked into images (keeps one image set for all languages).
- Video/audio/leaflet/wizard versions per section: audio done for shell
  text; per-section long-form audio needs section body text first
  (body copy is not in the 191-item text set — new translation pass).
- Section body copy itself (first days, practical steps, grief feelings,
  children and grief, money/paperwork, anniversaries): English source
  writing + translation is the biggest token item; itemise per section.

## 5. Images with text / infographics
- Audit twin images for baked-in English text (banners, conference
  photos excluded, Remembered artwork, Christmas asset): translated
  variants or text-free replacements, alt text in seven languages.
- Map embeds for drop-in venues: Google Maps UI language parameter per
  portal language; venue names stay English proper nouns.

## 6. Forms and documents
- Advanced Personal Info pack: charity-owned copy; translated summary
  sheet only (full 20-page translation is a separate decision; blank
  pack only, never completed personal data).
- Referral/contact form labels in seven languages if/when charity Google
  Forms go live (forms still simulated; real responses Dave/safeguarding
  only). Google Forms UI language is respondent-browser driven; label
  translation needs Dave approval of exact wording.
- Training/news documents, annual report: out of scope unless Dave asks.

## 7. Accessibility media
- BSL video / Easy Read versions: real provision unconfirmed (factual
  confirmation owed); do not promise in any language until confirmed.
- Audio description / large-print / dyslexia-friendly variants of leaflet
  and knowledge pack.

## Sequencing note
Cheapest first: Listen two audios (scripts short), leaflet PDFs (text
done), video captions (one transcript). Largest: knowledge-pack body
copy + drawings + per-section media. Each item: English source approved
by Dave for meaning/safeguards, GPT Thinking single bounded prompt,
Google Translate consolidation, Azure audio same process, draft-labelled,
background/gated until trustee/language decision.

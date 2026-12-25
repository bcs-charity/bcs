# Possible 2 — on-device Whisper dictation (prototype)

`whisper-p2.js` (21.8 KB, ~7.4 KB gzip) is a standalone, lazy-loaded module.
Nothing loads until dictation is opened; no model downloads until the user
taps **Download & dictate** after seeing the size. Voice is held in memory,
transcribed on-device, shown in an editable box, then discarded — never
stored or sent. Web Speech remains only as an explicit, labelled opt-in
(some browsers, e.g. Chrome, send voice to their maker).

This mirrors the Friggle pattern (Transformers.js 4.3.2, q8, lazy worker,
WebGPU if available else WASM, editable transcript, voice discarded) with
one crucial change: **multilingual** models (`onnx-community/whisper-base`
etc., from `openai/whisper-base`), never the English-only `.en` variants
Friggle uses. The selected language code is always passed explicitly.

## Integration snippet (parent: replace `voiceInto` in possible-2.html)

Keep the existing Web Speech function, renamed `voiceIntoBrowser`, as the
explicit fallback. Then:

```js
let whisperLoading = null;
function voiceInto(targetId) {
  if (window.P2Whisper) return startWhisper(targetId);
  if (!whisperLoading) {
    whisperLoading = new Promise((res, rej) => {
      const sc = document.createElement("script");
      sc.src = "whisper-p2.js"; sc.onload = res; sc.onerror = rej;
      document.head.appendChild(sc);
    });
  }
  whisperLoading.then(() => startWhisper(targetId))
    .catch(() => toast("Dictation module failed to load — please type instead."));
}
function startWhisper(targetId) {
  P2Whisper.voiceInto(targetId, {
    lang: S.lang,                 // default spoken language = UI language
    openSheet, closeSheet, toast, // Possible 2's own helpers (styling/focus)
    fallbackVoiceInto: voiceIntoBrowser
  });
}
window.voiceInto = voiceInto;     // existing call sites unchanged
```

The sheet offers: spoken-language picker (en/ro/gu/pa/ta/ur/pl/ar +
**Auto-detect**), model picker (Light/Standard/Best), the quality warning,
Type instead, and the labelled browser-voice alternative. Max 60 s per
dictation, Stop & transcribe / Cancel-discard, then an editable transcript
with Use this text / Discard. Only the chosen model + a "downloaded" flag
are kept in `localStorage`; no audio or transcript is stored by the module.

**Auto-detect is implemented, not assumed.** Transformers.js does not
auto-detect: omitting `language` silently defaults to English (verified —
Gujarati/Tamil/Urdu/Arabic clips came back as English nonsense). The module
scores the decoder's first-token language logits, restricted to the 8 BCS
languages. On the Azure clips that was 8/8 correct (unrestricted, Urdu
would be misread as Hindi; Punjabi's margin was small).

## Models, sizes, first-download cost (measured 25 Dec 2026)

q8 ONNX, totals include tokenizer + config:

| Model | Download | Verdict |
|---|---|---|
| whisper-tiny | 43.6 MB | Light fallback only; Tamil looped catastrophically without the repetition guard |
| **whisper-base** | **79.7 MB** | **Default.** Good en/pl, usable ro/ar/ur/ta, weak gu/pa |
| whisper-small | 251.8 MB | Optional "Best"; better ro/ta/ur/ar, still wrong script for gu/pa, slow/OOM risk on old phones |

Plus, once: Transformers.js bundle ~0.55 MB (~130 KB gzip) and the ONNX
Runtime WASM binary, 14 MB (plain) to 26–28 MB (asyncify/WebGPU build)
uncompressed; CDN compression makes the wire size smaller. So first use of
Standard is roughly a 95–110 MB uncompressed-equivalent download — Wi-Fi
territory, hence the consent sheet. Core Possible 2 is untouched: the
module itself is only fetched on first dictation tap.

## Test results — Azure welcome clips, language pinned

Input: `assets/audio-p2/welcome-*.mp3` (clean synthetic speech, 7.5–10.6 s;
hero line + "…is here Monday, Wednesday and Thursday, 9–3" equivalent).
Headless Node CPU (Transformers.js 4.3.2, q8) for all 8 × tiny/base/small,
plus headless Chromium (module Worker + WASM, self-hosted files) for en/gu.
Clean TTS is a best case; real distressed, accented, noisy speech will be
worse. Honest per-language summary at **base** (the default):

- **en** — near-perfect. **pl** — near-perfect.
- **ro** — understandable, several word errors (singur→"singor",
  miercuri→"miercul", joi→"joy", times garbled). Small mostly fixes it.
- **ar** — understandable, several word errors. Small better.
- **ur** — understandable-ish, word errors. Small better.
- **ta** — correct Tamil script, mostly right, some errors. Tiny looped
  one word ~50 times (31 s); `no_repeat_ngram_size: 3`, now in the module,
  stops the loop. Small better.
- **gu** — **romanised, not Gujarati script**, at every size (small:
  Devanagari). Intelligible transliteration, wrong script.
- **pa** — base looped punctuation (guard fixes it) then romanised/Urdu
  mix; small gives Devanagari transliteration. **Not Gurmukhi.**

So do not promise native-script dictation for Gujarati/Punjabi from Whisper
at any of these sizes. The sheet warns about this (including a specific
note when gu/pa is selected) and keeps Type / browser-voice routes visible.
Published FLEURS figures point the same way: pl/ro/ar are Whisper's
stronger languages here; ta/ur are mid; gu/pa are low-resource.

Timing (this VM, 1.5 shared CPU, per ~9 s clip): tiny 2.6–5.6 s,
base 4–10 s, small 8–19 s. Headless Chromium WASM, tiny: 16.3 s for the
first English clip including local model/WASM load, 8.8 s warm for Gujarati
with auto-detect. A WebGPU phone should be faster; a WASM-only old phone
will be slower. **Real-device timing/quality (especially iPhone Safari and
a low-end Android) is still owed** — nothing here proves phone performance.

## CDN vs self-host, cache/offline

Default (prototype): library from jsDelivr
(`@huggingface/transformers@4.3.2/+esm` — the `+esm` bundle is required;
the plain dist file has bare `onnxruntime-web` imports that fail in a
worker, verified), ORT WASM from jsDelivr, model from Hugging Face.
That means first dictation contacts jsDelivr + Hugging Face (download only;
no audio leaves the device), which needs a privacy-notice line and CSP
allowances (`script-src`/`connect-src` for both, `wasm-unsafe-eval`).

Self-host (production-preferred): set `window.P2_WHISPER_CONFIG` before
first use — see the header comment in `whisper-p2.js`. Verified working
headlessly with a locally bundled Transformers.js, local ORT WASM and
`localModelPath: "models/"` + `allowRemoteModels: false`. Two gotchas,
both found by testing: the library file must be a bundled build (bare
imports resolved), and `localModelPath` must stay **relative** (an
absolute-URL local path makes Transformers.js 4.3.2 skip loading the
processor/tokenizer when remote models are disabled).

Caching: model files go into Cache Storage (`transformers-cache`), separate
from the Possible 2 service worker — the current `possible-2-sw.js` passes
these requests through and its activate step only deletes
`bcs-possible2-*` caches, so model downloads survive app updates. After
first download, dictation works offline **if** the cache survives; browsers
can evict Cache Storage under storage pressure (iOS especially), and the
library/WASM rely on HTTP cache unless self-hosted and added to the SW
runtime cache. Consider `navigator.storage.persist()` after a successful
download. Multithreaded WASM needs COOP/COEP headers (SharedArrayBuffer);
Friggle deliberately didn't add them, and neither does this — WASM may be
single-threaded and slow, which is another reason WebGPU-first matters.

## Known limits / owed checks

- No streaming/interim transcript: record → stop → transcribe.
- 60 s cap per dictation (chunking handles >30 s internally).
- iOS Safari: MediaRecorder + WASM memory with base/small untested;
  small may OOM on low-memory phones. Device test owed.
- Auto-detect adds one encoder pass (~1–2 s here) and can pick wrong on
  short/code-switched speech; the sheet shows the detected language.
- The "downloaded" flag is a hint, not proof — if the cache was evicted,
  the next use simply downloads again (progress is shown either way).

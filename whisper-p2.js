/* Possible 2 — optional on-device Whisper dictation (prototype module).
 *
 * Design, mirroring the Friggle "Best listening" pattern (lazy worker,
 * Transformers.js, q8, WebGPU-if-available else WASM, editable transcript,
 * voice discarded, Web Speech only as an explicit opt-in) but MULTILINGUAL:
 * the models here are openai/whisper-{tiny,base,small} via onnx-community,
 * never the English-only ".en" variants.
 *
 * Nothing in this file loads until the user opens dictation, and no model
 * downloads until the user taps "Download & dictate" after seeing the size.
 * Audio is held in memory only, transcribed on this device, then discarded.
 * It is never stored, uploaded, or sent to BCS or any transcription service.
 * The only network traffic is downloading the library/model (once, cached).
 *
 * This one file is dual-purpose:
 *   - loaded in the page  -> exposes window.P2Whisper
 *   - loaded as a module Worker (same URL) -> runs the model off-thread
 * If module Workers are unavailable it falls back to running on the main
 * thread (works, but the page will feel frozen while transcribing).
 *
 * Self-hosting (production): set window.P2_WHISPER_CONFIG before first use:
 *   { transformersUrl: "assets/whisper/transformers.bundle.js", // must be a bundled build (bare onnxruntime imports resolved), e.g. saved jsDelivr +esm output
 *     wasmPaths: "assets/whisper/ort/",          // ORT .wasm/.mjs folder
 *     modelHost: "https://your-host/models/",    // mirror of HF layout, or
 *     localModelPath: "assets/models/", allowRemoteModels: false }
 * Model files keep the Hugging Face layout:
 *   <host>onnx-community/whisper-base/resolve/main/config.json etc.
 * (for localModelPath: assets/models/onnx-community/whisper-base/config.json)
 */
(function () {
  "use strict";

  var LANGS = {
    en: "English", ro: "Română", gu: "ગુજરાતી", pa: "ਪੰਜਾਬੀ",
    ta: "தமிழ்", ur: "اردو", pl: "Polski", ar: "العربية"
  };
  // Measured q8 download totals incl. tokenizer/config (25 Dec 2026 test).
  var MODELS = {
    tiny:  { id: "onnx-community/whisper-tiny",  mb: 44,  label: "Light (~44 MB) — weakest, especially Tamil/Gujarati/Punjabi" },
    base:  { id: "onnx-community/whisper-base",  mb: 80,  label: "Standard (~80 MB) — recommended" },
    small: { id: "onnx-community/whisper-small", mb: 252, label: "Best (~252 MB) — better Romanian/Tamil/Urdu/Arabic, slow on old phones" }
  };
  var QUALITY_NOTE =
    "Quality varies a lot by language, accent and model size. English and " +
    "Polish work best; Romanian, Arabic, Urdu and Tamil usually need " +
    "corrections; Gujarati and Punjabi may come out in the wrong script " +
    "or romanised. Always check and edit the text before using it.";
  var DEFAULTS = {
    transformersUrl:
      "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/+esm",
    model: "base",
    maxSeconds: 60
  };
  var configOverride = null; // set from the page via postMessage (worker)
  function config() {
    var c = configOverride ||
      (typeof self !== "undefined" && self.P2_WHISPER_CONFIG) || {};
    return Object.assign({}, DEFAULTS, c);
  }
  // Page-side: absolutise self-host paths so the worker resolves them
  // against the page, not its own script URL.
  function wireConfig() {
    var c = config(), out = {};
    ["transformersUrl", "wasmPaths", "modelHost", "localModelPath",
     "allowRemoteModels", "maxSeconds"].forEach(function (k) {
      if (c[k] == null) return;
      // localModelPath must stay relative: Transformers.js 4.3.2 treats an
      // absolute-URL local path as "not local" and then refuses to load the
      // processor/tokenizer when remote models are disabled (verified).
      // It resolves relative to this file's URL (the worker script).
      out[k] = (k === "allowRemoteModels" || k === "maxSeconds" ||
                k === "localModelPath" || /^https?:\/\//.test(c[k]))
        ? c[k] : new URL(c[k], location.href).href;
    });
    return out;
  }

  /* ---------------- worker side ---------------- */
  if (typeof document === "undefined") {
    var pipe = null, pipeKey = null, TF = null;

    async function loadPipeline(modelKey, onProgress) {
      var cfg = config();
      var key = modelKey;
      if (pipe && pipeKey === key) return pipe;
      if (!TF) TF = await import(cfg.transformersUrl);
      if (cfg.modelHost) TF.env.remoteHost = cfg.modelHost;
      if (cfg.localModelPath) { TF.env.localModelPath = cfg.localModelPath; TF.env.allowLocalModels = true; }
      if (cfg.allowRemoteModels === false) TF.env.allowRemoteModels = false;
      TF.env.useBrowserCache = true; // Cache Storage "transformers-cache"
      if (cfg.wasmPaths && TF.env.backends && TF.env.backends.onnx) {
        TF.env.backends.onnx.wasm.wasmPaths = cfg.wasmPaths;
      }
      var files = {};
      var progress = function (p) {
        if (p && p.file && typeof p.loaded === "number") {
          files[p.file] = { loaded: p.loaded, total: p.total || 0 };
          var loaded = 0, total = 0;
          Object.values(files).forEach(function (f) { loaded += f.loaded; total += f.total; });
          onProgress({ loaded: loaded, total: total, file: p.file });
        }
      };
      var devices = [];
      try {
        if (self.navigator && navigator.gpu && (await navigator.gpu.requestAdapter())) {
          devices.push("webgpu");
        }
      } catch (e) { /* fall through to wasm */ }
      devices.push("wasm");
      var lastErr = null;
      for (var i = 0; i < devices.length; i++) {
        try {
          pipe = await TF.pipeline(
            "automatic-speech-recognition", MODELS[modelKey].id,
            { dtype: "q8", device: devices[i], progress_callback: progress });
          pipeKey = key;
          pipe._p2device = devices[i];
          return pipe;
        } catch (e) { lastErr = e; pipe = null; }
      }
      throw lastErr || new Error("Whisper model failed to load");
    }

    // True language ID. Transformers.js does NOT auto-detect: omitting
    // `language` silently defaults to English (verified 25 Dec 2026).
    // So score the decoder's first-token logits over the language tokens,
    // restricted to the 8 BCS languages (unrestricted, Urdu -> Hindi).
    async function detectLanguage(audio) {
      var inputs = await pipe.processor(audio);
      var startId = pipe.model.generation_config.decoder_start_token_id; // 50258
      var decoderIds = new TF.Tensor(
        "int64", BigInt64Array.from([BigInt(startId)]), [1, 1]);
      var out = await pipe.model({
        input_features: inputs.input_features, decoder_input_ids: decoderIds
      });
      var logits = out.logits.data;
      var langToId = pipe.model.generation_config.lang_to_id;
      var best = null, bestScore = -Infinity, second = -Infinity;
      Object.keys(LANGS).forEach(function (code) {
        var id = langToId["<|" + code + "|>"];
        if (id == null) return;
        var s = logits[id];
        if (s > bestScore) { second = bestScore; bestScore = s; best = code; }
        else if (s > second) { second = s; }
      });
      return { language: best, margin: bestScore - second };
    }

    self.onmessage = async function (ev) {
      var msg = ev.data || {};
      if (msg.config) configOverride = msg.config;
      var post = function (m) { self.postMessage(Object.assign({ id: msg.id }, m)); };
      try {
        if (msg.type === "load") {
          var p = await loadPipeline(msg.model, function (pr) {
            post({ type: "progress", loaded: pr.loaded, total: pr.total });
          });
          post({ type: "ready", device: p._p2device });
        } else if (msg.type === "transcribe") {
          await loadPipeline(msg.model, function (pr) {
            post({ type: "progress", loaded: pr.loaded, total: pr.total });
          });
          var audio = new Float32Array(msg.audio);
          var language = msg.language, detected = null, margin = null;
          if (!language || language === "auto") {
            try {
              var d = await detectLanguage(audio);
              detected = d.language; margin = d.margin;
              language = detected || msg.fallbackLanguage || "en";
            } catch (e) {
              language = msg.fallbackLanguage || "en"; // disclosed to caller
            }
          }
          var out = await pipe(audio, {
            language: language,           // explicit code, never omitted
            task: "transcribe",
            chunk_length_s: 30, stride_length_s: 5,
            no_repeat_ngram_size: 3       // stops ta/pa repetition loops
          });
          audio.fill(0);                  // voice discarded
          post({ type: "result", text: (out.text || "").trim(),
                 language: language, detected: detected, margin: margin,
                 device: pipe._p2device });
        }
      } catch (e) {
        post({ type: "error", message: String((e && e.message) || e) });
      }
    };
    return;
  }

  /* ---------------- page side ---------------- */
  var scriptUrl = (document.currentScript && document.currentScript.src) ||
                  new URL("whisper-p2.js", location.href).href;
  var worker = null, workerBroken = false, seq = 0, pending = {};

  function getWorker() {
    if (workerBroken) return null;
    if (!worker) {
      try {
        worker = new Worker(scriptUrl, { type: "module" });
        worker.onmessage = function (ev) {
          var m = ev.data || {}, slot = pending[m.id];
          if (!slot) return;
          if (m.type === "progress") { slot.onProgress && slot.onProgress(m); }
          else { delete pending[m.id]; m.type === "error" ? slot.reject(new Error(m.message)) : slot.resolve(m); }
        };
        worker.onerror = function () {
          workerBroken = true;
          Object.values(pending).forEach(function (s) { s.reject(new Error("Whisper worker failed")); });
          pending = {};
        };
      } catch (e) { workerBroken = true; return null; }
    }
    return worker;
  }

  // Main-thread fallback: same code path, page may jank. Only if no Worker.
  var mainPipe = null;
  async function transcribeMainThread(audio, opts, onProgress) {
    var cfg = config();
    var TF = await import(cfg.transformersUrl);
    if (cfg.modelHost) TF.env.remoteHost = cfg.modelHost;
    if (cfg.localModelPath) { TF.env.localModelPath = cfg.localModelPath; TF.env.allowLocalModels = true; }
    if (cfg.allowRemoteModels === false) TF.env.allowRemoteModels = false;
    if (!mainPipe) {
      var device = "wasm";
      try {
        if (navigator.gpu && (await navigator.gpu.requestAdapter())) device = "webgpu";
      } catch (e) {}
      try {
        mainPipe = await TF.pipeline("automatic-speech-recognition",
          MODELS[opts.model].id, { dtype: "q8", device: device,
            progress_callback: function (p) {
              if (p && p.loaded != null) onProgress({ loaded: p.loaded, total: p.total || 0 });
            }});
      } catch (e) {
        if (device === "wasm") throw e;
        mainPipe = await TF.pipeline("automatic-speech-recognition",
          MODELS[opts.model].id, { dtype: "q8", device: "wasm" });
      }
    }
    var language = opts.language;
    if (!language || language === "auto") language = opts.fallbackLanguage || "en";
    var out = await mainPipe(audio, { language: language, task: "transcribe",
      chunk_length_s: 30, stride_length_s: 5, no_repeat_ngram_size: 3 });
    return { text: (out.text || "").trim(), language: language, detected: null };
  }

  function transcribe(audio, opts, onProgress) {
    var w = getWorker();
    if (!w) return transcribeMainThread(audio, opts, onProgress);
    return new Promise(function (resolve, reject) {
      var id = ++seq;
      pending[id] = { resolve: resolve, reject: reject, onProgress: onProgress };
      var copy = audio.slice(); // transferable copy; original wiped by caller
      w.postMessage({ id: id, type: "transcribe", model: opts.model,
        config: wireConfig(),
        language: opts.language, fallbackLanguage: opts.fallbackLanguage,
        audio: copy.buffer }, [copy.buffer]);
    });
  }

  async function decodeTo16k(blob) {
    var buf = await blob.arrayBuffer();
    var AC = window.AudioContext || window.webkitAudioContext;
    var ctx = new AC();
    var decoded = await ctx.decodeAudioData(buf);
    var frames = Math.ceil(decoded.duration * 16000);
    var off = new OfflineAudioContext(1, frames, 16000);
    var src = off.createBufferSource();
    src.buffer = decoded; src.connect(off.destination); src.start();
    var rendered = await off.startRendering();
    ctx.close && ctx.close();
    return rendered.getChannelData(0).slice();
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* Dictation sheet. opts: { lang, openSheet, closeSheet, toast,
   * fallbackVoiceInto } — pass Possible 2's own helpers so styling and
   * focus handling stay native. Without them a minimal overlay is used. */
  function voiceInto(targetId, opts) {
    opts = opts || {};
    var cfg = config();
    var uiLang = LANGS[opts.lang] ? opts.lang : "en";
    var openSheet = opts.openSheet, closeSheet = opts.closeSheet || function () {};
    var toast = opts.toast || function () {};
    if (!openSheet) { toast("P2Whisper.voiceInto needs openSheet/closeSheet from the page."); return; }

    var savedModel = "base";
    try { savedModel = localStorage.getItem("p2-whisper-model") || "base"; } catch (e) {}
    if (!MODELS[savedModel]) savedModel = "base";
    var downloaded = false;
    try { downloaded = localStorage.getItem("p2-whisper-ready-" + savedModel) === "1"; } catch (e) {}

    var langOptions = Object.keys(LANGS).map(function (k) {
      return '<option value="' + k + '"' + (k === uiLang ? " selected" : "") + ">" +
             esc(LANGS[k]) + "</option>";
    }).join("") + '<option value="auto">Auto-detect (of these 8 languages)</option>';
    var modelOptions = Object.keys(MODELS).map(function (k) {
      return '<option value="' + k + '"' + (k === savedModel ? " selected" : "") + ">" +
             esc(MODELS[k].label) + "</option>";
    }).join("");

    openSheet(
      "<h2>🎙️ Dictate — on this device</h2>" +
      "<p>Your voice is turned into text <strong>on this device</strong> and " +
      "then discarded. It is not recorded, stored or sent anywhere. You " +
      "check and edit the text before it is used.</p>" +
      (downloaded
        ? "<p class=\"meta\">The speech model is already downloaded on this device, so this also works offline.</p>"
        : "<p>First use downloads a speech model (size below) over your " +
          "connection — best on Wi-Fi. After that it is kept on this device " +
          "and works offline. Nothing downloads until you tap the button.</p>") +
      "<p class=\"meta\">" + esc(QUALITY_NOTE) + "</p>" +
      '<label>Spoken language<select id="wLang">' + langOptions + "</select></label>" +
      '<label>Speech model<select id="wModel">' + modelOptions + "</select></label>" +
      '<p id="wStatus" class="meta" role="status">Ready.</p>' +
      '<p class="row"><button class="btn" id="wStart">' +
        (downloaded ? "Start dictating" : "Download &amp; dictate") + "</button>" +
      '<button class="btn alt" id="wType" type="button">Type instead</button></p>' +
      (opts.fallbackVoiceInto
        ? '<p class="meta">No download? <button class="btn alt" id="wBrowser" type="button">' +
          "Use browser voice instead</button> — note: some browsers (e.g. Chrome) " +
          "send your voice to their maker to transcribe it.</p>"
        : "")
    );

    var status = function (t) {
      var el = document.getElementById("wStatus");
      if (el) el.textContent = t;
    };
    document.getElementById("wType").onclick = function () {
      closeSheet();
      var el = document.getElementById(targetId);
      if (el) el.focus();
    };
    var langSel = document.getElementById("wLang");
    var langHint = function () {
      if (langSel.value === "gu" || langSel.value === "pa") {
        status("Note: in our tests " + LANGS[langSel.value] +
          " dictation often came out romanised or in another script, " +
          "not " + LANGS[langSel.value] + " script. You can edit it, " +
          "type instead, or try browser voice below.");
      } else { status("Ready."); }
    };
    langSel.onchange = langHint; langHint();
    var browserBtn = document.getElementById("wBrowser");
    if (browserBtn) browserBtn.onclick = function () { opts.fallbackVoiceInto(targetId); };

    document.getElementById("wStart").onclick = async function () {
      var language = document.getElementById("wLang").value;
      var model = document.getElementById("wModel").value;
      try { localStorage.setItem("p2-whisper-model", model); } catch (e) {}
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia ||
          typeof MediaRecorder === "undefined") {
        status("Microphone recording is not supported in this browser — please type instead.");
        return;
      }
      var stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        status("Microphone permission was not given — please type instead. Nothing was recorded.");
        return;
      }
      var chunks = [], recorder = new MediaRecorder(stream), started = Date.now();
      var timer = null, stopped = false;
      openSheet(
        "<h2>🎙️ Listening…</h2>" +
        '<p id="wStatus" class="meta" role="status">Speak now. Up to ' +
        cfg.maxSeconds + " seconds. Your voice stays on this device and is discarded after transcription.</p>" +
        '<p class="row"><button class="btn" id="wStop">Stop &amp; transcribe</button>' +
        '<button class="btn alt" id="wCancel" type="button">Cancel — discard</button></p>'
      );
      var finish = function (discard) {
        if (stopped) return; stopped = true;
        clearInterval(timer);
        recorder.onstop = async function () {
          stream.getTracks().forEach(function (t) { t.stop(); });
          if (discard) { chunks = []; closeSheet(); toast("Discarded — nothing was kept."); return; }
          status("Transcribing on this device… first use also downloads the model.");
          try {
            var blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
            chunks = [];
            var audio = await decodeTo16k(blob);
            blob = null;
            var result = await transcribe(audio,
              { model: model, language: language, fallbackLanguage: uiLang },
              function (p) {
                if (p.total) status("Downloading speech model… " +
                  Math.min(100, Math.round(100 * p.loaded / p.total)) + "% (" +
                  (p.loaded / 1048576).toFixed(0) + " of " +
                  (p.total / 1048576).toFixed(0) + " MB, one time only)");
              });
            audio.fill(0);
            try { localStorage.setItem("p2-whisper-ready-" + model, "1"); } catch (e) {}
            showTranscript(result);
          } catch (e) {
            status("On-device transcription failed (" + esc(e.message || e) +
              "). Your voice was discarded. Please type, or try the smaller Light model.");
          }
        };
        try { recorder.stop(); } catch (e) { recorder.onstop(); }
      };
      document.getElementById("wStop").onclick = function () { finish(false); };
      document.getElementById("wCancel").onclick = function () { finish(true); };
      timer = setInterval(function () {
        var s = Math.round((Date.now() - started) / 1000);
        status("Listening… " + s + "s. Tap Stop when you have finished.");
        if (s >= cfg.maxSeconds) finish(false);
      }, 500);
      recorder.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      recorder.start();
    };

    function showTranscript(result) {
      var langName = LANGS[result.language] || result.language;
      openSheet(
        "<h2>Check your words</h2>" +
        '<p class="meta">Heard as ' + esc(langName) +
        (result.detected ? " (auto-detected)" : "") +
        ". Edit anything that is wrong — " + esc(QUALITY_NOTE) +
        " Your voice has been discarded.</p>" +
        '<label>Transcript<textarea id="wText" rows="5">' +
        esc(result.text) + "</textarea></label>" +
        '<p class="row"><button class="btn" id="wInsert">Use this text</button>' +
        '<button class="btn alt" id="wDiscard" type="button">Discard</button></p>'
      );
      document.getElementById("wInsert").onclick = function () {
        var text = document.getElementById("wText").value.trim();
        closeSheet();
        var el = document.getElementById(targetId);
        if (el && text) {
          el.value = (el.value ? el.value.replace(/\s+$/, "") + " " : "") + text;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.focus();
        }
        toast("Transcript added — you can still edit it. Voice was not stored.");
      };
      document.getElementById("wDiscard").onclick = function () {
        closeSheet(); toast("Transcript discarded.");
      };
    }
  }

  window.P2Whisper = {
    voiceInto: voiceInto,
    transcribe: transcribe,       // (Float32Array 16kHz mono, {model,language,fallbackLanguage}, onProgress)
    decodeTo16k: decodeTo16k,
    MODELS: MODELS, LANGS: LANGS, QUALITY_NOTE: QUALITY_NOTE,
    supported: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia &&
                  typeof MediaRecorder !== "undefined")
  };
})();

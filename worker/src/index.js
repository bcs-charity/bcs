/* BCS Possible 2 dummy-data API. Prototype only.
   - Dummy data only; personal data is rejected, never stored.
   - No emails/notifications. Rows auto-expire (TTL cleanup on write + /api/reset).
   - CORS locked to the trial origin (+ localhost for dev testing).
   - Live Azure TTS is a placeholder: 501 until a charity key is pasted
     server-side as the AZURE_SPEECH_KEY Worker secret by Jon/Dave. */
const ALLOWED_ORIGINS = new Set([
  "https://new.bereavementcareandsupport.co.uk",
  "http://localhost:8931",
  "http://127.0.0.1:8931",
]);
const MAX_BODY = 4096;
const TTL_DAYS = 7;
const PERSONAL_KEYS = /^(name|firstname|first_name|lastname|email|phone|tel|mobile|address|postcode|dob|dateofbirth|question|message|text|body|note|notes|free|freetext)$/i;
const LANGS = new Set(["en","ro","gu","pa","ta","ur","pl","ar"]);
const KINDS = {
  bookings:   { table: "bookings",   fields: ["group_id","kind"], aim: "Place held (dummy)" },
  callbacks:  { table: "bookings",   fields: ["service_id","group_id","when_pref"], aim: "Aim: within 2 working days (dummy)" },
  ask:        { table: "ask_threads",fields: ["reply_by","chars","lang"], aim: "Aim: reply within 2 working days (dummy)" },
  referrals:  { table: "referrals",  fields: ["route","lang"], aim: "Aim: reply within 5 working days (dummy)" },
  reminders:  { table: "reminders",  fields: ["date","lang"], aim: "Reminder noted (dummy, nothing sent)" },
  propositions:{ table: "propositions", fields: ["source","chars"], aim: "Proposition queued for approval (dummy)" },
};

function cors(req) {
  const origin = req.headers.get("Origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://new.bereavementcareandsupport.co.uk";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}
const json = (req, obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...cors(req) } });
const err = (req, status, code, message, retryable = false) =>
  json(req, { ok: false, code, message, retryable, prototype: true }, status);

// Simple per-IP rate limit (in-isolate; good enough for a dummy prototype).
const hits = new Map();
function rateLimited(req) {
  const ip = req.headers.get("CF-Connecting-IP") || "local";
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now); hits.set(ip, arr);
  return arr.length > 60;
}

async function cleanup(env) {
  const cutoff = new Date(Date.now() - TTL_DAYS * 864e5).toISOString();
  for (const t of ["bookings","ask_threads","referrals","reminders","propositions"])
    await env.DB.prepare(`DELETE FROM ${t} WHERE created_at < ?`).bind(cutoff).run().catch(() => {});
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    if (rateLimited(req)) return err(req, 429, "RATE_LIMIT", "Too many requests — wait a minute", true);

    try {
      if (path === "/api/health" && req.method === "GET") {
        const counts = {};
        for (const t of ["services","groups","bookings","ask_threads","referrals","reminders","propositions"]) {
          const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first();
          counts[t] = r.n;
        }
        return json(req, { ok: true, prototype: true, dummy: true, service: "bcs-possible2-api",
          counts, azureTts: env.AZURE_SPEECH_KEY ? "configured" : "placeholder-501",
          audio: env.AUDIO ? "r2" : "bundled-data-file", ttlDays: TTL_DAYS });
      }

      if (path === "/api/services" && req.method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM services ORDER BY id").all();
        return json(req, { ok: true, prototype: true, services: results.map(parseRow) });
      }
      if (path === "/api/groups" && req.method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM groups ORDER BY days").all();
        return json(req, { ok: true, prototype: true, groups: results.map(parseRow) });
      }
      if (path === "/api/propositions" && req.method === "GET") {
        const { results } = await env.DB.prepare("SELECT id,source,chars,status,created_at FROM propositions ORDER BY created_at DESC LIMIT 20").all();
        return json(req, { ok: true, prototype: true, propositions: results });
      }

      // Pre-generated Azure welcome clips from R2 (real clips, dummy content).
      const audioMatch = path.match(/^\/api\/audio\/welcome-([a-z]{2})\.mp3$/);
      if (audioMatch && req.method === "GET") {
        if (!LANGS.has(audioMatch[1])) return err(req, 404, "NOT_FOUND", "No clip for that language");
        if (!env.AUDIO) return err(req, 501, "AUDIO_NOT_CONFIGURED", "R2 audio not configured; page uses bundled clips", true);
        const obj = await env.AUDIO.get(`welcome-${audioMatch[1]}.mp3`);
        if (!obj) return err(req, 404, "NOT_FOUND", "Clip missing");
        return new Response(obj.body, { headers: { "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=86400", ...cors(req) } });
      }

      // Live Azure TTS placeholder — honest 501 until charity key is set server-side.
      if (path === "/api/tts" && req.method === "POST") {
        if (!env.AZURE_SPEECH_KEY)
          return err(req, 501, "AZURE_TTS_PLACEHOLDER",
            "Live Azure TTS is a placeholder. Pre-generated clips are real; a charity Azure key must be pasted server-side (Worker secret AZURE_SPEECH_KEY) by Jon/Dave to enable live synthesis.", false);
        return err(req, 501, "AZURE_TTS_NOT_ENABLED",
          "Key present but live synthesis is not enabled in this dummy prototype.", false);
      }

      // Reset dummy submissions (seed services/groups are kept). Prototype only.
      if (path === "/api/reset" && req.method === "POST") {
        for (const t of ["bookings","ask_threads","referrals","reminders","propositions"])
          await env.DB.prepare(`DELETE FROM ${t}`).run();
        return json(req, { ok: true, prototype: true, reset: true });
      }

      const kind = path.replace("/api/", "");
      if (req.method === "POST" && KINDS[kind]) {
        const raw = await req.text();
        if (raw.length > MAX_BODY) return err(req, 413, "TOO_LARGE", "Request too large for dummy prototype");
        let body = {};
        try { body = raw ? JSON.parse(raw) : {}; } catch { return err(req, 400, "BAD_JSON", "Body must be JSON"); }
        if (typeof body !== "object" || Array.isArray(body)) return err(req, 400, "BAD_BODY", "Body must be an object");
        // Reject personal data outright — dummy names only, nothing identifying.
        for (const k of Object.keys(body))
          if (PERSONAL_KEYS.test(k))
            return err(req, 422, "PERSONAL_DATA_REJECTED",
              `Field "${k}" is not accepted: this dummy prototype stores no personal data. Send only ids/codes.`);
        const spec = KINDS[kind];
        const clean = {};
        for (const f of spec.fields) {
          const v = body[f] ?? body[f.replace(/_id$/, "")] ?? body[f.replace("_pref", "")];
          if (v === undefined || v === null) { clean[f] = null; continue; }
          if (typeof v === "number") clean[f] = Math.max(0, Math.min(100000, Math.round(v)));
          else if (typeof v === "string" && /^[A-Za-z0-9 _\-:]{1,40}$/.test(v)) clean[f] = v;
          else return err(req, 422, "BAD_FIELD", `Field "${f}" must be a short code, not free text`);
        }
        if (clean.lang && !LANGS.has(clean.lang)) clean.lang = "en";
        if (body.forceError) return err(req, 503, "DUMMY_503", "Dummy backend unavailable — try again", true);
        const id = "dummy-" + crypto.randomUUID().slice(0, 8);
        const cols = ["id", ...spec.fields, "status", "created_at"];
        const vals = [id, ...spec.fields.map((f) => clean[f]), "received-dummy", new Date().toISOString()];
        await env.DB.prepare(
          `INSERT INTO ${spec.table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`
        ).bind(...vals).run();
        ctx.waitUntil(cleanup(env));
        return json(req, { ok: true, prototype: true, dummy: true, id, status: "received-dummy", aim: spec.aim }, 201);
      }

      return err(req, 404, "NOT_FOUND", "Unknown dummy endpoint");
    } catch (e) {
      return err(req, 500, "DUMMY_ERROR", "Dummy backend error", true);
    }
  },
};

function parseRow(r) {
  const o = { ...r };
  if(o.where_!==undefined){o.where=o.where_;delete o.where_} if(o.when_!==undefined){o.when=o.when_;delete o.when_} for (const k of ["need", "lang"]) if (typeof o[k] === "string") { try { o[k] = JSON.parse(o[k]); } catch {} }
  return o;
}

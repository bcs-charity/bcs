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


const GOOGLE_CLIENT_ID="117004760545-hpcplqb02eguic24j1v86sohhlvag5j5.apps.googleusercontent.com";
const ALLOWED_EMAILS=new Set(["jlscott.uk@gmail.com","davescott121@gmail.com","davescott@bereavementcareandsupport.co.uk"]);
let jwksCache=null,jwksAt=0;
const b64u=x=>{x=x.replace(/-/g,"+").replace(/_/g,"/");while(x.length%4)x+="=";return Uint8Array.from(atob(x),c=>c.charCodeAt(0))};
async function verifyGoogle(req){
 const h=req.headers.get("Authorization")||""; if(!h.startsWith("Bearer "))return null;
 const tok=h.slice(7),parts=tok.split("."); if(parts.length!==3)return null;
 let head,pay; try{head=JSON.parse(new TextDecoder().decode(b64u(parts[0])));pay=JSON.parse(new TextDecoder().decode(b64u(parts[1])))}catch{return null}
 if(head.alg!=="RS256"||pay.aud!==GOOGLE_CLIENT_ID||!["accounts.google.com","https://accounts.google.com"].includes(pay.iss))return null;
 if(!pay.exp||pay.exp*1000<Date.now()||pay.email_verified!==true||!ALLOWED_EMAILS.has(String(pay.email||"").toLowerCase()))return null;
 if(!jwksCache||Date.now()-jwksAt>3600000){const r=await fetch("https://www.googleapis.com/oauth2/v3/certs");if(!r.ok)return null;jwksCache=await r.json();jwksAt=Date.now()}
 const jwk=(jwksCache.keys||[]).find(k=>k.kid===head.kid); if(!jwk)return null;
 const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 const ok=await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,b64u(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1]));
 return ok?pay:null;
}

function cors(req) {
  const origin = req.headers.get("Origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://new.bereavementcareandsupport.co.uk";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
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


const LUNA_TASKS = {
  proposition: { maxTokens: 500, prompt: (t) => `Dummy/sanitised trustee message: "${t}". Return JSON only: {"action":string,"day":string|null,"new_time":string|null,"needs_confirmation":[string],"publish":false}. Do not invent venue/date.` },
  search_intent: { maxTokens: 500, prompt: (t) => `Dummy plain-need search: "${t}". Return JSON only: {"intents":[string],"language":string,"route":string,"urgency":"not-crisis-assumed","caveat":string}.` },
  ask_draft: { maxTokens: 700, prompt: (t) => `Draft Ask BCS reply max 90 words using ONLY approved real BCS content checked 23 Dec 2026: [A] BCS drop-ins are free and just turn up; Wealdstone Thursdays 10.30-12, Holy Trinity High Street HA3 5QX. [B] Office Mon/Wed/Thu 9-3, 020 8427 5720, The Lodge 64 Pinner Rd Harrow HA1 4HZ, charity 1157002. [C] Not crisis/counselling; Samaritans 116123. Dummy question: "${t}". Return JSON only: {"draft":string,"citations":[string],"human_approve_required":true}.` },
  translation_check: { maxTokens: 700, prompt: (t) => `Check this dummy translation draft: "${t}". Return JSON only: {"verdict":string,"issues":[string],"human_check_required":true}.` },
  feedback_themes: { maxTokens: 600, prompt: (t) => `Summarise dummy feedback comments: "${t}". Return JSON only: {"themes":[{"theme":string,"count":number}],"suggested_next_checks":[string]}.` },
};
const LUNA_DAILY_CAP = 50, LUNA_MONTHLY_CAP = 500;
async function lunaHandler(req, env) {
  if (env.BCS_LUNA_ENABLED !== "1" || !env.LUNA_API_KEY)
    return err(req, 501, "LUNA_NOT_CONFIGURED",
      "Live Luna is fail-closed: paste LUNA_API_KEY as a Worker secret and set BCS_LUNA_ENABLED=1 in the Cloudflare dashboard. Precomputed examples remain available.", false);
  const raw = await req.text();
  if (raw.length > 3000) return err(req, 413, "TOO_LARGE", "Dummy text too large (max 3000 chars)");
  let body; try { body = JSON.parse(raw); } catch { return err(req, 400, "BAD_JSON", "Body must be JSON"); }
  const spec = LUNA_TASKS[body.task];
  if (!spec) return err(req, 422, "BAD_TASK", "Task must be one of: " + Object.keys(LUNA_TASKS).join(", "));
  const text = String(body.text || "").trim();
  if (!text || text.length > 1200) return err(req, 422, "BAD_TEXT", "Dummy/sanitised text required, max 1200 chars. No personal or safeguarding text.");
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text) || /(?:\+44|0)\d{9,10}/.test(text.replace(/[\s-]/g, "")))
    return err(req, 422, "PERSONAL_DATA_REJECTED", "Looks like an email/phone number. Dummy/sanitised text only in this prototype.");
  const day = new Date().toISOString().slice(0, 10), month = day.slice(0, 7);
  const today = await env.DB.prepare("SELECT calls FROM luna_usage WHERE day=?").bind(day).first();
  const monthRow = await env.DB.prepare("SELECT COALESCE(SUM(calls),0) AS n FROM luna_usage WHERE day LIKE ?").bind(month + "%").first();
  if ((today?.calls || 0) >= LUNA_DAILY_CAP || monthRow.n >= LUNA_MONTHLY_CAP)
    return err(req, 429, "LUNA_CAP", "Luna cap reached (50/day, 500/month prototype caps)", false);
  const started = Date.now();
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.LUNA_API_KEY}` },
    body: JSON.stringify({ model: "gpt-6-luna", store: false,
      max_completion_tokens: spec.maxTokens,
      messages: [{ role: "user", content: spec.prompt(text.replace(/"/g, "'")) }] }),
  });
  if (!res.ok) return err(req, 502, "LUNA_UPSTREAM", "Luna call failed (" + res.status + ")", res.status === 429);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || "";
  let parsed; try { parsed = JSON.parse(content); }
  catch { return err(req, 502, "LUNA_BAD_JSON", "Luna returned non-JSON; discarded", true); }
  const tokens = data.usage?.total_tokens || 0;
  await env.DB.prepare("INSERT INTO luna_usage(day,calls,tokens) VALUES(?,1,?) ON CONFLICT(day) DO UPDATE SET calls=calls+1,tokens=tokens+excluded.tokens").bind(day, tokens).run();
  await env.DB.prepare("INSERT INTO luna_log(id,task,model,tokens,latency_ms,created_at) VALUES(?,?,?,?,?,?)")
    .bind("luna-" + crypto.randomUUID().slice(0, 8), body.task, data.model || "gpt-6-luna", tokens, Date.now() - started, new Date().toISOString()).run();
  return json(req, { ok: true, prototype: true, task: body.task, result: parsed,
    model: data.model, tokens, latencyMs: Date.now() - started,
    caps: { daily: LUNA_DAILY_CAP, monthly: LUNA_MONTHLY_CAP } });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    if (rateLimited(req)) return err(req, 429, "RATE_LIMIT", "Too many requests — wait a minute", true);
    const user=await verifyGoogle(req);
    if(!user) return err(req,401,"AUTH_REQUIRED","Sign in with an approved Google account. Luna and backend are gated.");
    if(path==="/api/auth/me"&&req.method==="GET") return json(req,{ok:true,email:user.email});

    try {
      if (path === "/api/health" && req.method === "GET") {
        const counts = {};
        for (const t of ["services","groups","bookings","ask_threads","referrals","reminders","propositions"]) {
          const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first();
          counts[t] = r.n;
        }
        return json(req, { ok: true, prototype: true, dummy: true, service: "bcs-possible2-api",
          counts, azureTts: env.AZURE_SPEECH_KEY ? "configured" : "placeholder-501", luna: (env.BCS_LUNA_ENABLED==="1"&&env.LUNA_API_KEY)?"enabled":"fail-closed",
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

      // Visitors area dummy endpoints: sample announcements/rota, counts-only stats.
      if (path === "/api/visitors/announcements" && req.method === "GET")
        return json(req, { ok: true, prototype: true, announcements: [
          { id: "real-1", text: "Initial Bereavement Training Tue 12 and 19 Jan 2027, The Lodge.", audience: "Visitors" },
          { id: "sample-2", text: "Monthly counts due Friday — counts only, never client names.", audience: "Visitors" }] });
      if (path === "/api/visitors/rota" && req.method === "GET")
        return json(req, { ok: true, prototype: true, rota: [
          { group: "Wealdstone drop-in", when: "Every Thu 10.30-12.00", host: "Sample cover", cover: "Sample cover" },
          { group: "Uxbridge Footprints", when: "Every Mon 10.30-11.30", host: "Sample cover", cover: "Office to confirm" }] });
      if (path === "/api/visitors/stats" && req.method === "POST") {
        const raw = await req.text();
        if (raw.length > 1000) return err(req, 413, "TOO_LARGE", "Counts only, small payload");
        let body; try { body = JSON.parse(raw); } catch { return err(req, 400, "BAD_JSON", "Body must be JSON"); }
        for (const k of Object.keys(body))
          if (!["month","visits","calls","groups","newPeople"].includes(k))
            return err(req, 422, "PERSONAL_DATA_REJECTED", "Counts only — no names or free text in Visitors stats.");
        if (!/^\d{4}-\d{2}$/.test(body.month || ""))
          return err(req, 422, "BAD_MONTH", "Month must be YYYY-MM");
        const nums = {};
        for (const k of ["visits","calls","groups","newPeople"]) {
          const v = Number(body[k]);
          if (!Number.isInteger(v) || v < 0 || v > 1000)
            return err(req, 422, "BAD_COUNT", k + " must be a whole count 0–1000");
          nums[k] = v;
        }
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS visitor_stats(id TEXT PRIMARY KEY,month TEXT,visits INTEGER,calls INTEGER,groups INTEGER,new_people INTEGER,created_at TEXT)").run();
        const id = "dummy-" + crypto.randomUUID().slice(0, 8);
        await env.DB.prepare("INSERT INTO visitor_stats VALUES(?,?,?,?,?,?,?)")
          .bind(id, body.month, nums.visits, nums.calls, nums.groups, nums.newPeople, new Date().toISOString()).run();
        return json(req, { ok: true, prototype: true, dummy: true, id, counts: nums }, 201);
      }

      if (path === "/api/test-feedback" && req.method === "POST") {
        let body; try { body = await req.json(); } catch { return err(req, 400, "BAD_JSON", "Body must be JSON"); }
        const tasks=["persona-spouse","persona-adult-child","persona-school-child","persona-low-english","persona-bsl","persona-low-vision","persona-faith","persona-funeral-admin","persona-anniversary","persona-professional","persona-trustee","persona-visitor-worried","persona-office","persona-volunteer","persona-donor","persona-offline","cms-group-time","cms-announcement","cms-trustee-approve","cms-undo","cms-stale","cms-leaflet","cms-luna-extract","cms-luna-rewrite","cms-luna-conflicts","worried","supervision","leaflet","group-week","stats","signin","pathway","public-group","language","help"];
        if (!tasks.includes(body.task) || !["easy","confusing"].includes(body.rating))
          return err(req, 422, "BAD_FEEDBACK", "Counts only: known task id and easy/confusing rating.");
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS test_feedback(id TEXT PRIMARY KEY,task TEXT,rating TEXT,created_at TEXT)").run();
        const id="dummy-"+crypto.randomUUID().slice(0,8);
        await env.DB.prepare("INSERT INTO test_feedback VALUES(?,?,?,?)").bind(id,body.task,body.rating,new Date().toISOString()).run();
        return json(req,{ok:true,prototype:true,dummy:true,id},201);
      }
      if (path === "/api/test-feedback" && req.method === "GET") {
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS test_feedback(id TEXT PRIMARY KEY,task TEXT,rating TEXT,created_at TEXT)").run();
        const {results}=await env.DB.prepare("SELECT task,rating,COUNT(*) AS n FROM test_feedback GROUP BY task,rating ORDER BY task,rating").all();
        return json(req,{ok:true,prototype:true,counts:results});
      }
      // Modern CMS dummy persistence: counts/codes only, no free text/personal data.
      if (path === "/api/cms/events" && req.method === "POST") {
        let body; try { body = await req.json(); } catch { return err(req, 400, "BAD_JSON", "Body must be JSON"); }
        const actions=["draft","publish","propose","undo","approve","reject","luna_extract","luna_rewrite","luna_alt","luna_accessibility","luna_translation","luna_conflicts","luna_summary"];
        const cols=["groups","services","announcements","events","handbook","leaflets","poster"];
        const roles=["dave","admin","office","supervisor","trustee"];
        if(Object.keys(body).some(k=>!["action","collection","role"].includes(k))||!actions.includes(body.action)||!cols.includes(body.collection)||!roles.includes(body.role))
          return err(req,422,"BAD_CMS_EVENT","Counts only: known action, collection and role codes. No free text or personal data.");
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS cms_events(id TEXT PRIMARY KEY,action TEXT,collection TEXT,role TEXT,created_at TEXT)").run();
        const id="dummy-"+crypto.randomUUID().slice(0,8);
        await env.DB.prepare("INSERT INTO cms_events VALUES(?,?,?,?,?)").bind(id,body.action,body.collection,body.role,new Date().toISOString()).run();
        return json(req,{ok:true,prototype:true,dummy:true,id,stored:"counts/codes only"},201);
      }
      if (path === "/api/cms/events" && req.method === "GET") {
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS cms_events(id TEXT PRIMARY KEY,action TEXT,collection TEXT,role TEXT,created_at TEXT)").run();
        const {results}=await env.DB.prepare("SELECT action,collection,COUNT(*) AS n FROM cms_events GROUP BY action,collection ORDER BY action,collection").all();
        return json(req,{ok:true,prototype:true,counts:results});
      }
      if (path === "/api/luna" && req.method === "POST") return lunaHandler(req, env);
      if (path === "/api/luna" && req.method === "GET")
        return json(req, { ok: true, prototype: true, enabled: env.BCS_LUNA_ENABLED === "1" && !!env.LUNA_API_KEY,
          tasks: Object.keys(LUNA_TASKS), caps: { daily: LUNA_DAILY_CAP, monthly: LUNA_MONTHLY_CAP },
          note: "Fail-closed until LUNA_API_KEY secret + BCS_LUNA_ENABLED=1 are set in Cloudflare dashboard." });

      // Live Azure TTS — server-side key only, short dummy text, capped.
      if (path === "/api/tts" && req.method === "POST") {
        if (!env.AZURE_SPEECH_KEY)
          return err(req, 501, "AZURE_TTS_PLACEHOLDER",
            "Live Azure TTS is a placeholder. Pre-generated clips are real; a charity Azure key must be pasted server-side (Worker secret AZURE_SPEECH_KEY) by Jon/Dave to enable live synthesis.", false);
        const raw = await req.text();
        if (raw.length > 2000) return err(req, 413, "TOO_LARGE", "Dummy text too large");
        let body; try { body = JSON.parse(raw); } catch { return err(req, 400, "BAD_JSON", "Body must be JSON"); }
        const text = String(body.text || "").trim();
        if (!text || text.length > 300) return err(req, 422, "BAD_TEXT", "Short dummy text required, max 300 chars");
        const VOICES = { en:["en-GB","en-GB-SoniaNeural"], ro:["ro-RO","ro-RO-AlinaNeural"],
          gu:["gu-IN","gu-IN-DhwaniNeural"], pa:["pa-IN","pa-IN-OjasNeural"],
          ta:["ta-IN","ta-IN-PallaviNeural"], ur:["ur-PK","ur-PK-UzmaNeural"],
          pl:["pl-PL","pl-PL-ZofiaNeural"], ar:["ar-EG","ar-EG-SalmaNeural"] };
        const [locale, voice] = VOICES[body.lang] || VOICES.en;
        const region = ["uksouth","ukwest","westeurope","northeurope"].includes(env.AZURE_SPEECH_REGION)
          ? env.AZURE_SPEECH_REGION : "uksouth";
        const day = new Date().toISOString().slice(0, 10);
        await env.DB.prepare("CREATE TABLE IF NOT EXISTS tts_usage(day TEXT PRIMARY KEY,calls INTEGER,chars INTEGER)").run();
        const used = await env.DB.prepare("SELECT calls,chars FROM tts_usage WHERE day=?").bind(day).first();
        if ((used?.calls || 0) >= 100 || (used?.chars || 0) + text.length > 20000)
          return err(req, 429, "TTS_CAP", "TTS prototype cap reached (100 calls / 20k chars per day)", false);
        const esc = text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
        const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}"><voice name="${voice}"><prosody rate="-10%">${esc}</prosody></voice></speak>`;
        const started = Date.now();
        const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
          method: "POST",
          headers: { "Content-Type": "application/ssml+xml",
            "User-Agent": "bcs-possible2-prototype",
            "X-Microsoft-OutputFormat": "audio-16khz-128kbitrate-mono-mp3",
            "Ocp-Apim-Subscription-Key": env.AZURE_SPEECH_KEY },
          body: ssml,
        });
        if (!res.ok) return err(req, 502, "AZURE_UPSTREAM", "Azure TTS failed (" + res.status + ")", res.status === 429);
        const audio = await res.arrayBuffer();
        await env.DB.prepare("INSERT INTO tts_usage(day,calls,chars) VALUES(?,1,?) ON CONFLICT(day) DO UPDATE SET calls=calls+1,chars=chars+excluded.chars").bind(day, text.length).run();
        return new Response(audio, { headers: { "Content-Type": "audio/mpeg",
          "X-BCS-Voice": voice, "X-BCS-Chars": String(text.length),
          "X-BCS-Latency-Ms": String(Date.now() - started), ...cors(req) } });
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

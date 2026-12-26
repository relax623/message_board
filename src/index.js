// /ip —— 返回访问者的出口 IP 及网络环境信息
//   curl https://go.relaxhub.top/ip               → 纯文本 IP
//   curl "https://go.relaxhub.top/ip?format=json" → JSON（全部字段）
//   浏览器打开 /ip 或 /ip?format=html             → 信息卡片页
// public/ 下的静态资源优先提供；没命中资源时才会执行到这里。

const CORS = { "access-control-allow-origin": "*" };

const COUNTRY = {
  CN: "中国", US: "美国", HK: "中国香港", TW: "中国台湾", MO: "中国澳门",
  JP: "日本", KR: "韩国", SG: "新加坡", MY: "马来西亚", TH: "泰国",
  VN: "越南", PH: "菲律宾", ID: "印度尼西亚", IN: "印度",
  GB: "英国", DE: "德国", FR: "法国", NL: "荷兰", IT: "意大利", ES: "西班牙",
  CH: "瑞士", SE: "瑞典", RU: "俄罗斯", CA: "加拿大", MX: "墨西哥",
  BR: "巴西", AU: "澳大利亚", NZ: "新西兰", TR: "土耳其", AE: "阿联酋",
  SA: "沙特阿拉伯", IL: "以色列", EG: "埃及", ZA: "南非",
};

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function flag(code) {
  if (!code || code.length !== 2) return "";
  const a = code.toUpperCase();
  return String.fromCodePoint(0x1f1e6 + a.charCodeAt(0) - 65) +
         String.fromCodePoint(0x1f1e6 + a.charCodeAt(1) - 65);
}

function countryLabel(code) {
  if (!code) return "";
  const name = COUNTRY[code];
  return flag(code) + " " + code + (name ? " · " + name : "");
}

function collect(request) {
  const cf = request.cf || {};
  return {
    ip: request.headers.get("CF-Connecting-IP") || "unknown",
    country: cf.country || null,
    region: cf.region || null,
    city: cf.city || null,
    asOrganization: cf.asOrganization || null,
    asn: cf.asn || null,
    colo: cf.colo || null,
    clientTcpRtt: cf.clientTcpRtt != null ? cf.clientTcpRtt : null,
    continent: cf.continent || null,
    regionCode: cf.regionCode || null,
    postalCode: cf.postalCode || null,
    latitude: cf.latitude || null,
    longitude: cf.longitude || null,
    timezone: cf.timezone || null,
    httpProtocol: cf.httpProtocol || null,
    tlsVersion: cf.tlsVersion || null,
    tlsCipher: cf.tlsCipher || null,
    userAgent: request.headers.get("User-Agent") || null,
    acceptLanguage: request.headers.get("Accept-Language") || null,
  };
}

function row(label, value) {
  if (value === null || value === undefined || value === "") return "";
  return '<div class="row"><span class="k">' + label + '</span><span class="v">' + esc(value) + '</span></div>';
}

function htmlPage(d) {
  const mainRows = [
    row("公网出口", d.ip),
    row("所在国家", countryLabel(d.country)),
    row("所在省份", d.region),
    row("所在城市", d.city),
    row("网络运营商", d.asOrganization),
    row("自治系统", d.asn ? "AS" + d.asn : ""),
    row("边缘节点", d.colo),
    row("网络延迟", d.clientTcpRtt != null ? d.clientTcpRtt + " ms" : ""),
  ].join("");

  const moreRows = [
    row("大洲", d.continent),
    row("区域代码", d.regionCode),
    row("邮编", d.postalCode),
    row("时区", d.timezone),
    row("经纬度", d.latitude && d.longitude ? d.latitude + ", " + d.longitude : ""),
    row("HTTP 协议", d.httpProtocol),
    row("TLS 版本", d.tlsVersion),
    row("TLS 加密套件", d.tlsCipher),
    row("浏览器", d.userAgent),
    row("语言", d.acceptLanguage),
  ].join("");

  return [
    '<!doctype html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    '<meta name="color-scheme" content="dark">',
    '<meta name="theme-color" content="#050814">',
    '<title>出口 IP · Relax</title>',
    '<style>',
    ':root{--bg:#050814;--ink:#f2f5fa;--muted:#8e9bb3;--faint:#5a6680;--accent:#38a7f2;--line:rgba(120,140,175,.18)}',
    '*{box-sizing:border-box}',
    'body{margin:0;min-height:100vh;background:var(--bg);color:var(--ink);font:15px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased}',
    '.glow{position:fixed;inset:0;pointer-events:none;background:radial-gradient(58% 42% at 6% 2%,rgba(31,154,190,.22),transparent 70%),radial-gradient(55% 45% at 97% 98%,rgba(108,58,190,.28),transparent 70%)}',
    'main{position:relative;max-width:640px;margin:0 auto;padding:28px 18px 44px}',
    'h1{font-size:12px;letter-spacing:.18em;color:var(--faint);font-weight:600;margin:0 0 8px}',
    '.ip{font:600 clamp(28px,8.5vw,40px)/1.15 ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all}',
    '.loc{margin:8px 0 0;color:var(--muted);font-size:14px}',
    '.card{margin-top:20px;border:1px solid var(--line);border-radius:16px;background:rgba(255,255,255,.02);padding:2px 16px}',
    '.row{display:flex;gap:14px;padding:11px 0;border-bottom:1px solid var(--line);font-size:13.5px}',
    '.row:last-child{border-bottom:0}',
    '.k{flex:0 0 98px;color:var(--faint)}',
    '.v{flex:1;min-width:0;word-break:break-word}',
    'h2{font-size:12px;letter-spacing:.14em;color:var(--faint);margin:26px 0 8px;font-weight:600}',
    'a.back{display:inline-block;margin-top:26px;color:var(--accent);text-decoration:none;font-size:14px}',
    'a.back+a.back{margin-left:14px}',
    'h1 .tools{float:right;display:inline-flex;gap:14px;align-items:center}',
    'h1 .tools a,h1 .tools button{color:var(--faint);background:none;border:0;padding:0;margin:0;font:inherit;font-size:12px;letter-spacing:0;text-decoration:none;cursor:pointer}',
    'h1 .tools a:hover,h1 .tools button:hover{color:var(--muted)}',
    '</style>',
    '</head>',
    '<body>',
    '<div class="glow"></div>',
    '<main>',
    '<h1>出口 IP<span class="tools"><button type="button" id="refresh">强制刷新</button><a href="/ip?format=json">JSON</a></span></h1>',
    '<div class="ip">' + esc(d.ip) + '</div>',
    '<p class="loc">' + esc([flag(d.country), d.country, d.region, d.city].filter(Boolean).join(" · ")) + '</p>',
    '<div class="card">' + mainRows + '</div>',
    '<h2>更多信息</h2>',
    '<div class="card">' + moreRows + '</div>',
    '<a class="back" href="/">← 返回 Relax</a>',
    '<a class="back" href="/me/">浏览器透视眼 →</a>',
    '</main>',
    '<script>',
    'document.getElementById("refresh").addEventListener("click",function(){var u=new URL(location.href);u.searchParams.set("t",Date.now());location.replace(u.toString());});',
    '</script>',
    '</body>',
    '</html>',
  ].join("\n");
}

// ───────── 留言板（D1 + 口令） ─────────
const GB_COOKIE = "gb_auth";
const GB_MAX_AGE = 60 * 60 * 24 * 30;
const GB_NAME_MAX = 20;
const GB_CONTENT_MAX = 200;
const GB_DAILY_LIMIT = 5;
let gbSchemaReady = false;

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(str)));
  return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}

function gbSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function gbCheckPass(input, env) {
  const hashes = String(env.GUESTBOOK_PASS_HASH || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
  if (!hashes.length) return false;
  const norm = String(input || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const h = await sha256Hex(norm);
  for (let i = 0; i < hashes.length; i++) if (gbSafeEqual(h, hashes[i])) return true;
  return false;
}

function gbCookieValue(request, name) {
  const raw = request.headers.get("Cookie") || "";
  const parts = raw.split(";");
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].trim();
    const eq = p.indexOf("=");
    if (eq > 0 && p.slice(0, eq) === name) return p.slice(eq + 1);
  }
  return "";
}

async function gbToken(env) {
  return await sha256Hex("relax-go-guestbook:" + (env.GUESTBOOK_PASS_HASH || ""));
}

async function gbAuthed(request, env) {
  const tok = gbCookieValue(request, GB_COOKIE);
  if (!tok) return false;
  return gbSafeEqual(tok, await gbToken(env));
}

async function gbEnsure(env) {
  if (gbSchemaReady) return;
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS messages (" +
    "id INTEGER PRIMARY KEY AUTOINCREMENT, " +
    "name TEXT NOT NULL, " +
    "content TEXT NOT NULL, " +
    "created_at TEXT NOT NULL, " +
    "ip_hash TEXT)"
  ).run();
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS login_fails (ip_hash TEXT NOT NULL, ts TEXT NOT NULL)"
  ).run();
  gbSchemaReady = true;
}

function gbJson(data, status, extra) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, extra || {}),
  });
}

async function handleGuestbook(request, env, path) {
  if (path === "/api/guestbook/login") {
    if (request.method !== "POST") return gbJson({ ok: false }, 405);
    let body = {};
    try { body = await request.json(); } catch (e) {}
    const ip = request.headers.get("CF-Connecting-IP") || "";
    const ipHash = (await sha256Hex("relax-gb-ip:" + ip)).slice(0, 16);
    try { await gbEnsure(env); } catch (e) { return gbJson({ ok: false, error: "server" }, 500); }
    const cutoff = new Date(Date.now() - 3600 * 1000).toISOString();
    const fails = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_fails WHERE ip_hash = ? AND ts > ?").bind(ipHash, cutoff).first();
    if (fails && fails.n >= 10) return gbJson({ ok: false, error: "rate" }, 429);

    const token = String(body.pass || body.k || body.token || "");
    if (!(await gbCheckPass(token, env))) {
      await env.DB.prepare("INSERT INTO login_fails (ip_hash, ts) VALUES (?, ?)").bind(ipHash, new Date().toISOString()).run();
      return gbJson({ ok: false, error: "wrong" }, 401);
    }
    await env.DB.prepare("DELETE FROM login_fails WHERE ip_hash = ?").bind(ipHash).run();
    const tok = await gbToken(env);
    return gbJson({ ok: true }, 200, {
      "set-cookie": GB_COOKIE + "=" + tok + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + GB_MAX_AGE,
    });
  }

  if (path === "/api/guestbook/delete") {
    if (request.method !== "POST") return gbJson({ ok: false }, 405);
    if (!(await gbAuthed(request, env))) return gbJson({ ok: false, error: "auth" }, 401);
    await gbEnsure(env);
    let body = {};
    try { body = await request.json(); } catch (e) {}
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) return gbJson({ ok: false, error: "bad" }, 400);
    await env.DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
    return gbJson({ ok: true });
  }

  if (path === "/api/guestbook") {
    if (!(await gbAuthed(request, env))) return gbJson({ ok: false, error: "auth" }, 401);
    await gbEnsure(env);

    if (request.method === "GET") {
      const res = await env.DB.prepare("SELECT id, name, content, created_at FROM messages ORDER BY id DESC LIMIT 50").all();
      const messages = (res.results || []).map(function (r) {
        return { id: r.id, name: r.name, content: r.content, createdAt: r.created_at };
      });
      return gbJson({ ok: true, messages: messages });
    }

    if (request.method === "POST") {
      let body = {};
      try { body = await request.json(); } catch (e) { return gbJson({ ok: false, error: "bad" }, 400); }
      if (String(body.website || "").trim() !== "") return gbJson({ ok: true });
      const name = String(body.name || "").replace(/\s+/g, " ").trim().slice(0, GB_NAME_MAX) || "匿名";
      const content = String(body.content || "").trim().slice(0, GB_CONTENT_MAX);
      if (!content) return gbJson({ ok: false, error: "empty" }, 400);

      const ip = request.headers.get("CF-Connecting-IP") || "";
      const ipHash = (await sha256Hex("relax-gb-ip:" + ip)).slice(0, 16);
      const cutoff = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM messages WHERE ip_hash = ? AND created_at > ?").bind(ipHash, cutoff).first();
      if (row && row.n >= GB_DAILY_LIMIT) return gbJson({ ok: false, error: "rate" }, 429);

      const now = new Date().toISOString();
      await env.DB.prepare("INSERT INTO messages (name, content, created_at, ip_hash) VALUES (?, ?, ?, ?)").bind(name, content, now, ipHash).run();
      return gbJson({ ok: true });
    }

    return gbJson({ ok: false }, 405);
  }

  return gbJson({ ok: false }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path.indexOf("/api/guestbook") === 0) {
      try {
        return await handleGuestbook(request, env, path);
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, error: "server" }), {
          status: 500,
          headers: { "content-type": "application/json; charset=utf-8" },
        });
      }
    }

    if (path === "/ip" || path === "/ip.json") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: CORS });
      }

      const d = collect(request);
      const fmt = url.searchParams.get("format");
      const wantsJson = path === "/ip.json" || fmt === "json";
      const wantsHtml = fmt === "html" || (!wantsJson && fmt !== "text" && (request.headers.get("accept") || "").includes("text/html"));

      if (wantsHtml) {
        return new Response(htmlPage(d), {
          status: 200,
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
        });
      }

      if (wantsJson) {
        return new Response(JSON.stringify(d) + "\n", {
          status: 200,
          headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS },
        });
      }

      return new Response(d.ip + "\n", {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", ...CORS },
      });
    }

    return new Response("Not Found\n", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};

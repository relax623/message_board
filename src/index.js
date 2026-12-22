// /ip —— 返回访问者的出口 IP 及归属信息（类似 api.ipify.org，但更丰富）
//   curl https://go.relaxhub.top/ip                 → 纯文本 IP
//   curl "https://go.relaxhub.top/ip?format=json"   → JSON（国家、省市、ASN、运营商、时区、CF 节点等）
//   https://go.relaxhub.top/ip?format=html          → 信息卡片页（浏览器默认也会得到 HTML）
//   浏览器打开                                       → 信息卡片页
// public/ 下的静态资源优先提供；没命中资源时才会执行到这里。

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
};

const TEXT_HEADERS = {
  "content-type": "text/plain; charset=utf-8",
  "cache-control": "no-store",
  ...CORS,
};

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  ...CORS,
};

const COUNTRY_NAMES = {
  CN: "中国", US: "美国", HK: "中国香港", TW: "中国台湾", MO: "中国澳门",
  JP: "日本", KR: "韩国", SG: "新加坡", MY: "马来西亚", TH: "泰国",
  VN: "越南", PH: "菲律宾", ID: "印度尼西亚", IN: "印度",
  GB: "英国", DE: "德国", FR: "法国", NL: "荷兰", IT: "意大利", ES: "西班牙",
  CH: "瑞士", SE: "瑞典", RU: "俄罗斯", CA: "加拿大", MX: "墨西哥",
  BR: "巴西", AU: "澳大利亚", NZ: "新西兰", TR: "土耳其", AE: "阿联酋",
  SA: "沙特阿拉伯", IL: "以色列", EG: "埃及", ZA: "南非"
};

function countryName(code) {
  if (!code) return "未知";
  return COUNTRY_NAMES[code] || code;
}

function flag(code) {
  if (!code || code.length !== 2) return "";
  const a = code.toUpperCase();
  return String.fromCodePoint(0x1f1e6 + a.charCodeAt(0) - 65) +
         String.fromCodePoint(0x1f1e6 + a.charCodeAt(1) - 65);
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function collect(request) {
  const cf = request.cf || {};
  const ip =
    request.headers.get("CF-Connecting-IP") ||
    (request.headers.get("X-Forwarded-For") || "").split(",")[0].trim() ||
    "unknown";

  return {
    ip,
    country: cf.country || request.headers.get("CF-IPCountry") || null,
    continent: cf.continent || null,
    region: cf.region || null,
    regionCode: cf.regionCode || null,
    city: cf.city || null,
    postalCode: cf.postalCode || null,
    latitude: cf.latitude || null,
    longitude: cf.longitude || null,
    timezone: cf.timezone || null,
    asn: cf.asn || null,
    asOrganization: cf.asOrganization || null,
    colo: cf.colo || null,
    httpProtocol: cf.httpProtocol || null,
    tlsVersion: cf.tlsVersion || null,
    tlsCipher: cf.tlsCipher || null,
    clientTcpRtt: cf.clientTcpRtt != null ? cf.clientTcpRtt : null,
    userAgent: request.headers.get("User-Agent") || null,
    acceptLanguage: request.headers.get("Accept-Language") || null,
  };
}

function row(label, value) {
  if (value === null || value === undefined || value === "") return "";
  return '<div class="row"><span class="k">' + label + '</span><span class="v">' + esc(value) + '</span></div>';
}

function htmlPage(d) {
  const asn = d.asn ? "AS" + d.asn : "";
  const where = [d.country ? flag(d.country) + " " + countryName(d.country) : "", d.region, d.city].filter(Boolean).join(" · ");
  const rows = [
    row("国家/地区", d.country ? flag(d.country) + " " + countryName(d.country) + " (" + d.country + ")" : ""),
    row("省 / 市", [d.region, d.city].filter(Boolean).join(" · ")),
    row("邮编", d.postalCode),
    row("运营商", d.asOrganization),
    row("ASN", asn),
    row("时区", d.timezone),
    row("坐标", d.latitude && d.longitude ? d.latitude + ", " + d.longitude : ""),
    row("大洲", d.continent),
    row("CF 边缘节点", d.colo),
    row("协议", [d.httpProtocol, d.tlsVersion].filter(Boolean).join(" · ")),
    row("TCP 往返", d.clientTcpRtt != null ? d.clientTcpRtt + " ms" : ""),
    row("浏览器", d.userAgent),
    row("语言", d.acceptLanguage),
  ].filter(Boolean).join("");

  const lines = [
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
    '.card{margin-top:22px;border:1px solid var(--line);border-radius:16px;background:rgba(255,255,255,.02);padding:2px 16px}',
    '.row{display:flex;gap:14px;padding:11px 0;border-bottom:1px solid var(--line);font-size:13.5px}',
    '.row:last-child{border-bottom:0}',
    '.k{flex:0 0 98px;color:var(--faint)}',
    '.v{flex:1;min-width:0;word-break:break-word}',
    'h2{font-size:12px;letter-spacing:.14em;color:var(--faint);margin:26px 0 8px;font-weight:600}',
    '.tag{margin:22px 0 4px;font-size:12px;letter-spacing:.08em;color:var(--faint);font-weight:600}',
    '.tag:first-of-type{margin-top:0}',
    '.badge{display:inline-block;margin-left:8px;padding:1px 8px;border-radius:999px;font-size:11px;letter-spacing:0;border:1px solid var(--line);color:var(--muted);vertical-align:2px}',
    '.badge[hidden]{display:none}',
    'details{margin-top:20px;border:1px solid var(--line);border-radius:16px;background:rgba(255,255,255,.02);padding:0 16px}',
    'summary{cursor:pointer;padding:12px 0;font-size:13px;color:var(--muted)}',
    'pre{margin:0 0 14px;overflow:auto;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--muted);white-space:pre-wrap;word-break:break-word}',
    'a.back{display:inline-block;margin-top:26px;color:var(--accent);text-decoration:none;font-size:14px}',
    '</style>',
    '</head>',
    '<body>',
    '<div class="glow"></div>',
    '<main>',
    '<h1>出口 IP · 双线路</h1>',
    '<div class="tag">线路 A · go.relaxhub.top<span class="badge">' + (d.country === "CN" ? "国内" : (d.country ? "国外" : "")) + '</span></div>',
    '<div class="ip">' + esc(d.ip) + '</div>',
    '<p class="loc">' + esc(where) + '</p>',
    '<div class="tag">线路 B · workers.dev<span class="badge" id="bbadge" hidden></span></div>',
    '<div class="ip" id="peer-ip">检测中…</div>',
    '<p class="loc" id="peer-loc"></p>',
    '<div class="card">' + rows + '</div>',
    '<details><summary>合并 JSON（direct / overseas）</summary><pre id="dual-json">…</pre></details>',
    '<div id="direct-data" hidden data-json="' + esc(JSON.stringify(d)) + '"></div>',
    '<a class="back" href="/">← 返回 Relax</a>',
    '</main>',
    '<script>',
    '(function(){',
    '  var ipEl=document.getElementById("peer-ip"),locEl=document.getElementById("peer-loc"),badge=document.getElementById("bbadge"),outEl=document.getElementById("dual-json");',
    '  var DIRECT=JSON.parse(document.getElementById("direct-data").getAttribute("data-json"));',
    '  var MAIN=DIRECT.ip;',
    '  function flag(c){if(!c||c.length!==2)return "";var a=c.toUpperCase();return String.fromCodePoint(0x1f1e6+a.charCodeAt(0)-65)+String.fromCodePoint(0x1f1e6+a.charCodeAt(1)-65);}',
    '  function cname(c){try{var n=new Intl.DisplayNames(["zh-CN"],{type:"region"}).of(c);return n||c;}catch(e){return c;}}',
    '  function put(o){if(outEl)outEl.textContent=JSON.stringify({direct:DIRECT,overseas:o},null,2);}',
    '  function none(why){ipEl.textContent="null";locEl.textContent="没有国外出口 · "+why;badge.hidden=true;put(null);}',
    '  fetch("https://message-board.relax567777.workers.dev/ip?format=json",{cache:"no-store"})',
    '    .then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})',
    '    .then(function(d){',
    '      if(d.ip===MAIN){none("与线路 A 相同");return;}',
    '      ipEl.textContent=d.ip;',
    '      var where=[flag(d.country),cname(d.country),d.region,d.city].filter(Boolean).join(" · ");',
    '      locEl.textContent=[where,d.asOrganization].filter(Boolean).join(" · ");',
    '      badge.textContent=(d.country==="CN"?"国内":"国外");badge.hidden=false;',
    '      put(d);',
    '    })',
    '    .catch(function(){none("连不上");});',
    '})();',
    '</script>',
    '</body>',
    '</html>',
  ];
  return lines.join("\n");
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/ip" || path === "/ip.json") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: CORS });
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method Not Allowed\n", { status: 405, headers: TEXT_HEADERS });
      }

      const d = collect(request);
      const wantsJson = path === "/ip.json" || url.searchParams.get("format") === "json";
      const fmt = url.searchParams.get("format");
      const wantsHtml = fmt === "html"
        || (!wantsJson && fmt !== "text" && (request.headers.get("accept") || "").includes("text/html"));

      if (wantsHtml) {
        return new Response(request.method === "HEAD" ? null : htmlPage(d), {
          status: 200,
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
        });
      }

      if (wantsJson) {
        return new Response(request.method === "HEAD" ? null : JSON.stringify(d) + "\n", { status: 200, headers: JSON_HEADERS });
      }

      return new Response(request.method === "HEAD" ? null : d.ip + "\n", { status: 200, headers: TEXT_HEADERS });
    }

    return new Response("Not Found\n", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};

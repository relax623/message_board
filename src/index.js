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

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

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

// /ip —— 返回访问者的出口 IP（像 api.ipify.org）
//   curl https://go.relaxhub.top/ip               → 纯文本 IP
//   curl "https://go.relaxhub.top/ip?format=json" → {"ip":"..."}
// public/ 下的静态资源优先提供；没命中资源时才会执行到这里。
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/ip" || path === "/ip.json") {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const asJson = path === "/ip.json" || url.searchParams.get("format") === "json";

      const headers = {
        "content-type": asJson ? "application/json; charset=utf-8" : "text/plain; charset=utf-8",
        "cache-control": "no-store",
        "access-control-allow-origin": "*",
      };

      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers });
      }

      const body = asJson ? JSON.stringify({ ip }) + "\n" : ip + "\n";
      return new Response(body, { headers });
    }

    return new Response("Not Found\n", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};

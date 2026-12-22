// /ip —— 返回访问者的出口 IP，用法和 api.ipify.org 一样：
//   curl https://go.relaxhub.top/ip
//   curl "https://go.relaxhub.top/ip?format=json"
// public/ 下的静态资源优先提供；请求没命中资源时才会执行到这里。
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/ip" || path === "/ip.json") {
      const ip =
        request.headers.get("CF-Connecting-IP") ||
        (request.headers.get("X-Forwarded-For") || "").split(",")[0].trim() ||
        "unknown";

      const asJson = path === "/ip.json" || url.searchParams.get("format") === "json";

      const headers = {
        "content-type": asJson ? "application/json; charset=utf-8" : "text/plain; charset=utf-8",
        "cache-control": "no-store",
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, HEAD, OPTIONS",
      };

      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers });
      }

      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method Not Allowed\n", { status: 405, headers });
      }

      const body = asJson ? JSON.stringify({ ip }) + "\n" : ip + "\n";
      return new Response(request.method === "HEAD" ? null : body, { status: 200, headers });
    }

    return new Response("Not Found\n", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};

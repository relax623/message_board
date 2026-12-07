"""Relax 导航页：RelaxThink / RelaxHub 两个站点的跳转入口。

部署：Belmo Web Service，Language 选 Python，Start Command 填 python app.py。
/health 供平台健康检查使用，必须返回 200。
访问计数存在 SQLite（data/visits.db），容器重建会归零，够用就行。
"""
import os
import sqlite3
import sys
from datetime import datetime, timedelta, timezone

from flask import Flask, g, make_response, render_template_string, request

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get("DATA_DIR", os.path.join(APP_DIR, "data"))
DB_PATH = os.path.join(DATA_DIR, "visits.db")

# 固定 UTC+8，不依赖容器时区
TZ = timezone(timedelta(hours=8))

SITES = [
    {
        "first": "Relax",
        "accent": "Think",
        "tagline": "Personal Technology · Digital Space",
        "domain": "relaxthink.com",
        "url": "https://relaxthink.com",
    },
    {
        "first": "Relax",
        "accent": "Hub",
        "tagline": "Explore · Create · Connect",
        "domain": "relaxhub.top",
        "url": "https://relaxhub.top",
    },
]

app = Flask(__name__)


def get_db():
    if "db" not in g:
        db = None
        try:
            os.makedirs(DATA_DIR, exist_ok=True)
            db = sqlite3.connect(DB_PATH, timeout=5)
            db.execute(
                "CREATE TABLE IF NOT EXISTS stats ("
                "key TEXT PRIMARY KEY, value INTEGER NOT NULL DEFAULT 0)"
            )
            db.commit()
        except (OSError, sqlite3.Error):
            db = None
        g.db = db
    return g.db


@app.teardown_appcontext
def close_db(exc):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def bump_visits():
    """没有 cookie 的访问才 +1，刷新页面不会重复计数。"""
    db = get_db()
    if db is None:
        return 0
    try:
        seen = request.cookies.get("seen")
        if not seen:
            db.execute(
                "INSERT INTO stats (key, value) VALUES ('visits', 1) "
                "ON CONFLICT(key) DO UPDATE SET value = value + 1"
            )
            db.commit()
        row = db.execute("SELECT value FROM stats WHERE key = 'visits'").fetchone()
        return row[0] if row else 0
    except sqlite3.Error:
        return 0


PAGE = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#050814">
<title>Relax</title>
<style>
  :root {
    --bg: #050814;
    --ink: #f2f5fa;
    --muted: #8e9bb3;
    --faint: #5a6680;
    --accent: #38a7f2;
    --line: rgba(120, 140, 175, .18);
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0;
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    color: var(--ink);
    font: 16px/1.6 -apple-system, BlinkMacSystemFont, "PingFang SC",
          "HarmonyOS Sans SC", "Microsoft YaHei", sans-serif;
    -webkit-font-smoothing: antialiased;
    -webkit-tap-highlight-color: transparent;
    overflow-x: hidden;
  }
  .glow, .stars { position: fixed; inset: 0; pointer-events: none; }
  .glow {
    background:
      radial-gradient(58% 42% at 6% 2%, rgba(31, 154, 190, .22), transparent 70%),
      radial-gradient(55% 45% at 97% 98%, rgba(108, 58, 190, .28), transparent 70%);
  }
  .stars {
    background-image:
      radial-gradient(1.2px 1.2px at 30px 40px, rgba(255,255,255,.55), transparent 60%),
      radial-gradient(1px 1px at 118px 92px, rgba(255,255,255,.34), transparent 60%),
      radial-gradient(1.4px 1.4px at 192px 158px, rgba(255,255,255,.46), transparent 60%),
      radial-gradient(1px 1px at 62px 202px, rgba(255,255,255,.3), transparent 60%),
      radial-gradient(1px 1px at 232px 62px, rgba(255,255,255,.26), transparent 60%);
    background-size: 260px 240px;
    opacity: .75;
  }
  main {
    position: relative;
    z-index: 1;
    flex: 1;
    width: 100%;
    max-width: 760px;
    margin: 0 auto;
    padding: clamp(28px, 9vh, 84px) clamp(18px, 6vw, 40px) clamp(20px, 5vh, 48px);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .entry {
    display: block;
    color: inherit;
    text-decoration: none;
    padding: clamp(22px, 6vw, 40px) 6px;
    border-radius: 18px;
    transition: background .18s ease, transform .18s ease;
  }
  .entry:hover, .entry:focus-visible {
    background: rgba(255, 255, 255, .028);
    transform: translateY(-1px);
  }
  .entry:active { transform: translateY(0); }
  .entry:focus-visible { outline: 2px solid rgba(56, 167, 242, .55); outline-offset: 2px; }
  .brand {
    margin: 0;
    text-align: center;
    font-size: clamp(34px, 9.5vw, 58px);
    font-weight: 700;
    letter-spacing: -.03em;
    line-height: 1.1;
  }
  .brand .a { color: var(--ink); }
  .brand .b { color: var(--accent); }
  .sub {
    margin: 14px 0 0;
    text-align: center;
    font-size: clamp(14px, 3.6vw, 17px);
    color: var(--muted);
  }
  .domain {
    margin: 10px 0 0;
    text-align: center;
    font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace;
    letter-spacing: .12em;
    color: var(--faint);
  }
  .divider {
    height: 1px;
    margin: clamp(14px, 4vw, 26px) 0;
    background: linear-gradient(90deg, transparent, var(--line) 10%, var(--line) 90%, transparent);
  }
  footer {
    position: relative;
    z-index: 1;
    padding: 0 16px calc(18px + env(safe-area-inset-bottom));
    text-align: center;
    font-size: 11.5px;
    color: var(--faint);
    font-variant-numeric: tabular-nums;
  }
  @media (prefers-reduced-motion: reduce) {
    * { transition: none !important; }
  }
</style>
</head>
<body>
<div class="glow"></div>
<div class="stars"></div>
<main>
  {% for s in sites %}
  <a class="entry" href="{{ s.url }}" target="_blank" rel="noopener noreferrer">
    <div class="brand"><span class="a">{{ s.first }}</span><span class="b">{{ s.accent }}</span></div>
    <p class="sub">{{ s.tagline }}</p>
    <p class="domain">{{ s.domain }}</p>
  </a>
  {% if not loop.last %}<div class="divider"></div>{% endif %}
  {% endfor %}
</main>
<footer>{{ now }} · 第 {{ visits }} 次访问 · Python {{ py }}</footer>
</body>
</html>
"""


@app.route("/")
def index():
    visits = bump_visits()
    html = render_template_string(
        PAGE,
        sites=SITES,
        visits=visits,
        now=datetime.now(TZ).strftime("%Y-%m-%d %H:%M"),
        py=sys.version.split()[0],
    )
    resp = make_response(html)
    if not request.cookies.get("seen"):
        resp.set_cookie("seen", "1", max_age=6 * 3600, samesite="Lax")
    return resp


@app.route("/health")
def health():
    return "ok", 200


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="0.0.0.0", port=port)

"""Belmo 演示小站：Flask 留言板 + 访问统计 + 服务器信息。

部署说明：
- Belmo 上新建 Web Service，选这个仓库，Language 选 Python，
  Start Command 填 python app.py。
- 数据存在 SQLite 文件里（data/guestbook.db），服务重启/重建后
  数据可能丢失，演示用没问题，别当正式数据库用。
- /health 是平台健康检查要访问的地址，必须返回 200。
"""
import os
import sqlite3
import sys
from datetime import datetime

from flask import Flask, g, redirect, render_template_string, request, url_for

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get("DATA_DIR", os.path.join(APP_DIR, "data"))
DB_PATH = os.path.join(DATA_DIR, "guestbook.db")

app = Flask(__name__)


def get_db():
    if "db" not in g:
        os.makedirs(DATA_DIR, exist_ok=True)
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute(
            """CREATE TABLE IF NOT EXISTS messages (
                   id INTEGER PRIMARY KEY AUTOINCREMENT,
                   name TEXT NOT NULL,
                   body TEXT NOT NULL,
                   created_at TEXT NOT NULL
               )"""
        )
        g.db.execute(
            """CREATE TABLE IF NOT EXISTS stats (
                   key TEXT PRIMARY KEY,
                   value INTEGER NOT NULL DEFAULT 0
               )"""
        )
        g.db.commit()
        # 第一次建表时留一条欢迎留言，页面一打开就不空
        count = g.db.execute("SELECT COUNT(*) FROM messages").fetchone()[0]
        if count == 0:
            g.db.execute(
                "INSERT INTO messages (name, body, created_at) VALUES (?, ?, ?)",
                ("站长", "欢迎来到演示小站！在下面留个言试试，提交后马上就能看到。",
                 datetime.now().strftime("%Y-%m-%d %H:%M")),
            )
            g.db.commit()
    return g.db


@app.teardown_appcontext
def close_db(exc):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def mem_usage_mb():
    try:
        with open("/proc/self/status", encoding="utf-8") as f:
            for line in f:
                if line.startswith("VmRSS:"):
                    return round(int(line.split()[1]) / 1024, 1)
    except OSError:
        pass
    return None


PAGE = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Belmo 演示小站</title>
<style>
  :root {
    --bg: #0b0e14;
    --surface: #12161f;
    --surface-2: #161b26;
    --line: #222a38;
    --text: #e6e9ef;
    --muted: #8b95a7;
    --faint: #5d6779;
    --accent: #7c8cff;
    --accent-ink: #0b0e14;
    --danger: #e5645c;
    --radius: 14px;
    --radius-sm: 10px;
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font: 15px/1.65 -apple-system, BlinkMacSystemFont, "PingFang SC",
          "HarmonyOS Sans SC", "Microsoft YaHei", sans-serif;
    -webkit-font-smoothing: antialiased;
    -webkit-tap-highlight-color: transparent;
  }
  .wrap {
    max-width: 680px;
    margin: 0 auto;
    padding: clamp(24px, 6vw, 48px) clamp(14px, 4vw, 24px) 56px;
  }
  header { text-align: center; margin-bottom: 26px; }
  h1 {
    margin: 0 0 6px;
    font-size: 21px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: #cfd6e4;
  }
  .sub { margin: 0; font-size: 13px; color: var(--faint); line-height: 1.5; }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin-bottom: 18px;
  }
  .stat {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    padding: 14px 8px;
    text-align: center;
  }
  .stat b {
    display: block;
    font-size: 22px;
    font-weight: 600;
    color: var(--text);
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    line-height: 1.2;
  }
  .stat span { display: block; margin-top: 2px; font-size: 12px; color: var(--faint); }

  form.compose {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 14px;
    margin-bottom: 22px;
  }
  input, textarea {
    display: block;
    width: 100%;
    background: var(--surface-2);
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    color: var(--text);
    padding: 11px 12px;
    font: inherit;
    margin-bottom: 10px;
    transition: border-color .15s ease, box-shadow .15s ease;
  }
  input::placeholder, textarea::placeholder { color: var(--faint); }
  textarea { resize: vertical; min-height: 84px; }
  input:focus-visible, textarea:focus-visible {
    outline: none;
    border-color: var(--accent);
    box-shadow: 0 0 0 3px rgba(124, 140, 255, .16);
  }
  button {
    font: inherit;
    cursor: pointer;
    border: none;
    border-radius: var(--radius-sm);
    transition: filter .15s ease, transform .05s ease, color .15s ease;
  }
  .submit {
    width: 100%;
    min-height: 44px;
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 600;
  }
  .submit:hover { filter: brightness(1.08); }
  .submit:active { transform: translateY(1px); }

  .list { display: flex; flex-direction: column; gap: 10px; }
  .msg {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    padding: 12px 14px;
  }
  .msg-head { display: flex; align-items: baseline; gap: 8px; margin-bottom: 5px; }
  .who { font-size: 13px; font-weight: 600; color: #c3cbdb; }
  .when { font-size: 12px; color: var(--faint); font-variant-numeric: tabular-nums; }
  .del-form { margin: 0 0 0 auto; }
  .del {
    background: none;
    color: var(--faint);
    font-size: 12px;
    padding: 2px 6px;
    border-radius: 6px;
  }
  .del:hover { color: var(--danger); background: rgba(229, 100, 92, .1); }
  .body { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }

  .empty {
    text-align: center;
    color: var(--faint);
    font-size: 13px;
    padding: 26px 0;
    border: 1px dashed var(--line);
    border-radius: var(--radius-sm);
  }
  .foot {
    margin: 26px 0 0;
    text-align: center;
    font-size: 12px;
    color: var(--faint);
    font-variant-numeric: tabular-nums;
  }
  @media (max-width: 420px) {
    .stat b { font-size: 19px; }
    .stat span { font-size: 11px; }
    .stat { padding: 12px 6px; }
  }
  @media (prefers-reduced-motion: reduce) {
    * { transition: none !important; }
  }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>Belmo 演示小站</h1>
    <p class="sub">跑在 Belmo 免费容器里的 Flask 留言板 · 每次打开都是一次真实后端请求</p>
  </header>

  <div class="stats">
    <div class="stat"><b>{{ visits }}</b><span>累计访问</span></div>
    <div class="stat"><b>{{ count }}</b><span>留言条数</span></div>
    <div class="stat"><b>{{ mem }}</b><span>内存 MB</span></div>
  </div>

  <form class="compose" method="post" action="/add">
    <input name="name" maxlength="20" placeholder="你的名字" required>
    <textarea name="body" rows="3" maxlength="200" placeholder="写点什么…" required></textarea>
    <button class="submit" type="submit">发布留言</button>
  </form>

  <div class="list">
    {% for m in messages %}
    <article class="msg">
      <div class="msg-head">
        <span class="who">{{ m.name }}</span>
        <span class="when">{{ m.created_at }}</span>
        <form class="del-form" method="post" action="/delete/{{ m.id }}">
          <button class="del" type="submit">删除</button>
        </form>
      </div>
      <p class="body">{{ m.body }}</p>
    </article>
    {% else %}
    <div class="empty">还没有留言，来做第一个。</div>
    {% endfor %}
  </div>

  <p class="foot">{{ now }} · Python {{ py }} · 跑在 Belmo 免费容器上</p>
</div>
</body>
</html>
"""


@app.route("/")
def index():
    db = get_db()
    db.execute("INSERT INTO stats (key, value) VALUES ('visits', 1) "
               "ON CONFLICT(key) DO UPDATE SET value = value + 1")
    db.commit()
    visits = db.execute("SELECT value FROM stats WHERE key='visits'").fetchone()[0]
    messages = db.execute(
        "SELECT * FROM messages ORDER BY id DESC").fetchall()
    return render_template_string(
        PAGE,
        visits=visits,
        count=len(messages),
        messages=messages,
        mem=mem_usage_mb() or "—",
        now=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        py=sys.version.split()[0],
    )


@app.route("/add", methods=["POST"])
def add():
    name = (request.form.get("name") or "匿名").strip()[:20]
    body = (request.form.get("body") or "").strip()[:200]
    if body:
        db = get_db()
        db.execute(
            "INSERT INTO messages (name, body, created_at) VALUES (?, ?, ?)",
            (name, body, datetime.now().strftime("%Y-%m-%d %H:%M")),
        )
        db.commit()
    return redirect(url_for("index"))


@app.route("/delete/<int:mid>", methods=["POST"])
def delete(mid):
    db = get_db()
    db.execute("DELETE FROM messages WHERE id = ?", (mid,))
    db.commit()
    return redirect(url_for("index"))


@app.route("/health")
def health():
    return "ok", 200


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="0.0.0.0", port=port)

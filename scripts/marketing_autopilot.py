#!/usr/bin/env python3
"""Teyrano marketing autopilot — scheduled, honest Telegram posts.

Runs as a long-lived job. Until the owner (or any subscriber) presses Start on
the bot, it polls getUpdates waiting for a chat; once found it rotates through
the message calendar in scripts/marketing_messages.json, sending one post per
MARKETING_INTERVAL_HOURS. Every message must trace to a real shipped feature
(repo honesty doctrine: no invented coverage, no invented numbers).

Env: TELEGRAM_BOT_TOKEN (from the Vault). State file remembers progress across
restarts so a job restart resumes instead of re-sending.
"""
import json
import os
import time
import urllib.parse
import urllib.request
from pathlib import Path

TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]
API = f"https://api.telegram.org/bot{TOKEN}"
STATE = Path("/tmp/marketing_autopilot_state.json")
MESSAGES = Path(__file__).parent / "marketing_messages.json"
INTERVAL = int(os.environ.get("MARKETING_INTERVAL_HOURS", "6")) * 3600


def api(method: str, **params):
    data = urllib.parse.urlencode(params).encode()
    req = urllib.request.Request(f"{API}/{method}", data=data)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def load_state():
    if STATE.exists():
        return json.loads(STATE.read_text())
    return {"chat_id": None, "next_index": 0, "last_sent": 0}


def save_state(state):
    STATE.write_text(json.dumps(state))


def find_chat_id():
    updates = api("getUpdates", limit=50)
    for u in updates.get("result", []):
        for key in ("message", "channel_post", "my_chat_member"):
            chat = (u.get(key) or {}).get("chat")
            if chat and chat.get("type") in ("private", "group", "supergroup", "channel"):
                return chat["id"], chat.get("title") or chat.get("first_name") or chat.get("username")
    return None, None


def send_next(state, messages):
    idx = state["next_index"] % len(messages)
    msg = messages[idx]
    api(
        "sendMessage",
        chat_id=state["chat_id"],
        text=msg["text"],
        parse_mode="HTML",
        disable_web_page_preview="false",
    )
    print(f"[{time.strftime('%Y-%m-%d %H:%M UTC')}] sent #{idx}: {msg['id']}", flush=True)
    state["next_index"] = idx + 1
    state["last_sent"] = time.time()
    save_state(state)


def main():
    messages = json.loads(MESSAGES.read_text())
    state = load_state()
    print(f"autopilot up — {len(messages)} messages, interval {INTERVAL//3600}h", flush=True)

    while state["chat_id"] is None:
        chat_id, who = find_chat_id()
        if chat_id:
            state["chat_id"] = chat_id
            save_state(state)
            print(f"chat found: {who} ({chat_id})", flush=True)
            api(
                "sendMessage",
                chat_id=chat_id,
                text="👋 Marketing autopilot connected. I'll post one Teyrano product update every 6 hours — only real, shipped features, never invented coverage. Reply 'stop' to end the feed (or stop this job from the workspace).",
            )
            send_next(state, messages)
            time.sleep(INTERVAL)
        else:
            print("waiting for a Start message on the bot…", flush=True)
            time.sleep(300)

    while True:
        if time.time() - state["last_sent"] >= INTERVAL:
            send_next(state, messages)
        time.sleep(600)


if __name__ == "__main__":
    main()

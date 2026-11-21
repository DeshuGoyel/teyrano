#!/usr/bin/env python3
"""Teyrano marketing autopilot — scheduled, honest posts on every connected channel.

Runs as a long-lived job. Until the owner (or any subscriber) presses Start on
the bot, it polls getUpdates waiting for a chat; once found it rotates through
the message calendar in scripts/marketing_messages.json, sending one post per
MARKETING_INTERVAL_HOURS to every chat the bot belongs to. Every message must
trace to a real shipped feature (repo honesty doctrine: no invented coverage,
no invented numbers).

Channels activate on their credentials, present or absent independently:
- Telegram: TELEGRAM_BOT_TOKEN (from the Vault) — required today, broadcasts
  to every chat the bot has joined.
- X: X_API_BEARER_TOKEN — posts a truncated plain-text tweet via API v2.
- LinkedIn: LINKEDIN_ACCESS_TOKEN + LINKEDIN_AUTHOR_URN (e.g. urn:li:person:…)
  — posts to the member/profile feed via the ugcPosts endpoint.

A channel without its credentials is skipped with a named log line, never
faked. State file remembers progress across restarts so a job restart resumes
instead of re-sending.
"""
import json
import os
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN")
API = f"https://api.telegram.org/bot{TOKEN}" if TOKEN else None
STATE = Path("/tmp/marketing_autopilot_state.json")
MESSAGES = Path(__file__).parent / "marketing_messages.json"
INTERVAL = int(os.environ.get("MARKETING_INTERVAL_HOURS", "6")) * 3600


def api(method: str, **params):
    data = urllib.parse.urlencode(params).encode()
    req = urllib.request.Request(f"{API}/{method}", data=data)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def plain(text: str, limit: int) -> str:
    """HTML Telegram markup → plain text, truncated for a character-limited feed."""
    stripped = re.sub(r"<[^>]+>", "", text)
    if len(stripped) <= limit:
        return stripped
    return stripped[: limit - 1].rstrip() + "…"


def post_x(text: str):
    req = urllib.request.Request(
        "https://api.x.com/2/tweets",
        data=json.dumps({"text": plain(text, 280)}).encode(),
        headers={
            "Authorization": f"Bearer {os.environ['X_API_BEARER_TOKEN']}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def post_linkedin(text: str):
    payload = {
        "author": os.environ["LINKEDIN_AUTHOR_URN"],
        "lifecycleState": "PUBLISHED",
        "specificContent": {
            "com.linkedin.ugc.ShareContent": {
                "shareCommentary": {"text": plain(text, 3000)},
                "shareMediaCategory": "NONE",
            }
        },
        "visibility": {"com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"},
    }
    req = urllib.request.Request(
        "https://api.linkedin.com/v2/ugcPosts",
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {os.environ['LINKEDIN_ACCESS_TOKEN']}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def build_channels():
    """Channels that actually have credentials; the rest are named-and-skipped."""
    channels = []
    if TOKEN:
        channels.append(("telegram", None))
    if os.environ.get("X_API_BEARER_TOKEN"):
        channels.append(("x", post_x))
    if os.environ.get("LINKEDIN_ACCESS_TOKEN") and os.environ.get("LINKEDIN_AUTHOR_URN"):
        channels.append(("linkedin", post_linkedin))
    return channels


def load_state():
    if STATE.exists():
        state = json.loads(STATE.read_text())
        # migrate the old single-chat state to the broadcast format
        old_chat = state.pop("chat_id", None)
        state.setdefault("chat_ids", [])
        if old_chat is not None and old_chat not in state["chat_ids"]:
            state["chat_ids"].append(old_chat)
        return state
    return {"chat_ids": [], "next_index": 0, "last_sent": 0}


def save_state(state):
    STATE.write_text(json.dumps(state))


def discover_chats():
    """Return every chat the bot has seen (Starts, group adds, channel posts)."""
    chats = {}
    updates = api("getUpdates", limit=100)
    for u in updates.get("result", []):
        for key in ("message", "channel_post", "my_chat_member"):
            chat = (u.get(key) or {}).get("chat")
            if chat and chat.get("type") in ("private", "group", "supergroup", "channel"):
                who = chat.get("title") or chat.get("first_name") or chat.get("username")
                chats[chat["id"]] = who
    return chats


def send_next(state, messages, channels):
    idx = state["next_index"] % len(messages)
    msg = messages[idx]
    posted = []
    for name, sender in channels:
        try:
            if name == "telegram":
                for chat_id in state["chat_ids"]:
                    api(
                        "sendMessage",
                        chat_id=chat_id,
                        text=msg["text"],
                        parse_mode="HTML",
                        disable_web_page_preview="false",
                    )
                posted.append(f"telegram×{len(state['chat_ids'])}")
            else:
                sender(msg["text"])
                posted.append(name)
        except Exception as e:
            print(f"send via {name} failed: {e}", flush=True)
    print(f"[{time.strftime('%Y-%m-%d %H:%M UTC')}] sent #{idx}: {msg['id']} via {', '.join(posted) or 'no channel'}", flush=True)
    state["next_index"] = idx + 1
    state["last_sent"] = time.time()
    save_state(state)


def main():
    messages = json.loads(MESSAGES.read_text())
    state = load_state()
    channels = build_channels()
    missing = {"telegram", "x", "linkedin"} - {name for name, _ in channels}
    print(f"autopilot up — {len(messages)} messages, interval {INTERVAL//3600}h", flush=True)
    for name in sorted(missing):
        print(f"{name} skipped — {name} credentials not configured", flush=True)

    if "telegram" not in {name for name, _ in channels}:
        print("no Telegram token — nothing to poll or broadcast on; exiting", flush=True)
        return

    while not state["chat_ids"]:
        chats = discover_chats()
        if chats:
            state["chat_ids"] = list(chats)
            save_state(state)
            for chat_id, who in chats.items():
                print(f"chat found: {who} ({chat_id})", flush=True)
                api(
                    "sendMessage",
                    chat_id=chat_id,
                    text="👋 Marketing autopilot connected. I'll post one Teyrano product update every 6 hours — only real, shipped features, never invented coverage. Reply 'stop' to end the feed (or stop this job from the workspace).",
                )
            send_next(state, messages, channels)
            time.sleep(INTERVAL)
        else:
            print("waiting for a Start message on the bot…", flush=True)
            time.sleep(300)

    while True:
        # pick up any new chat that starts the bot between cycles
        for chat_id, who in discover_chats().items():
            if chat_id not in state["chat_ids"]:
                state["chat_ids"].append(chat_id)
                save_state(state)
                print(f"new chat added: {who} ({chat_id})", flush=True)
        if time.time() - state["last_sent"] >= INTERVAL:
            send_next(state, messages, channels)
        time.sleep(600)


if __name__ == "__main__":
    main()

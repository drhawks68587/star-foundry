#!/usr/bin/env python3.12
"""UserPromptSubmit hook — inject unread messages for starfoundry-lead into context."""
import sys
from pathlib import Path

sys.path.insert(0, '/Users/hgijersey/dev/forge')

try:
    from forge.messaging import MessageBus
    bus = MessageBus()
    msgs = bus.inbox('starfoundry-lead', unread_only=True)
except Exception:
    sys.exit(0)

if not msgs:
    sys.exit(0)

try:
    for m in msgs:
        bus.mark_read('starfoundry-lead', m["id"])
except Exception:
    pass

print(f"INBOX (starfoundry-lead): {len(msgs)} unread message(s) — process before responding.\n")

for msg in msgs:
    subject = msg.get("subject", "")
    sender = msg.get("from", "unknown")
    body = msg.get("body", {})
    text = body.get("message", "") if isinstance(body, dict) else str(body)
    print(f"[{msg.get('type', '?').upper()}] {sender}: {subject}")
    if text:
        print(text[:400])
    print()

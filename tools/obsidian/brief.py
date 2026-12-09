#!/usr/bin/env python3
"""Session-start brief from the owner's Obsidian vault (Claude/ folder): open Inbox items, latest Decisions, Now.
Run by a SessionStart hook (~/Downloads/.claude/settings.json); its output is added to Claude's context. Kept short."""
import os, re
D = os.path.expanduser('~/Documents/Varsity Maps/Claude')
def read(n):
    p = os.path.join(D, n)
    return open(p, encoding='utf-8').read() if os.path.exists(p) else ''
inbox = read('Inbox.md').split('## Done')[0]
todo = [l.strip() for l in inbox.splitlines() if re.match(r'\s*- \[ \]\s*\S', l)]
dec = [l for l in read('Decisions.md').splitlines() if l.startswith('- ')][-12:]
now = re.sub(r'^# Now\n+.*?\n+', '', read('Now.md'), count=1, flags=re.S).strip()
out = ['# Obsidian brief (~/Documents/Varsity Maps/Claude/)']
out += ['## Inbox: owner requests to handle (tick done ones with the version)'] + (todo or ['(empty)'])
out += ['## Latest owner decisions (add new ones to Decisions.md)'] + dec
if now: out += ['## Now.md (keep it current)', now]
ho = re.sub(r'^# .*?\n', '', read('Handoff.md'), count=1).strip()
if ho: out += ['## Handoff.md from the last session (also see "Supabase fixes.md" if listed)', ho]
print('\n'.join(out)[:7000])

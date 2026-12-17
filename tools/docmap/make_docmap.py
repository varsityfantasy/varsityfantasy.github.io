#!/usr/bin/env python3
"""Builds docs/DOCMAP.md: a small index so agents can jump to the right doc
section or history entry instead of opening big files.
Run after editing any doc: python3 tools/docmap/make_docmap.py"""
import os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = lambda *a: os.path.join(R, *a)
def kb(f):
    try: return f"{os.path.getsize(P(f))/1024:,.0f} KB"
    except OSError: return "missing"

# What each file is for. (file, what is in it, when to read it, how to read it)
DOCS = [
 ("CLAUDE.md", "Rules, workflow, owner preferences, 'Rules to keep'", "Every session, first", "Read whole (small)"),
 ("docs/HANDOVER.md", "Catch-up: recent work, open items, owner answers, dashboard plan", "Fresh session / new account", "Read whole (small)"),
 ("docs/ROUTING.md", "Which agent fixes which problem", "Before sending agents", "Read whole (small)"),
 ("docs/DOCMAP.md", "This index", "Before opening any other doc or big file", "Read whole"),
 ("docs/NOTES.md", "Accounts, basketball decisions, other sections, MaxPreps, marketing, owner to-dos", "Background on one topic", "Pick a section below, read only its lines"),
 ("docs/HISTORY.md", "One note per version (why things are the way they are)", "Only when you need why/when a feature changed", "Use the topic index below, then sed -n that line"),
 ("docs/SCORES_TASK.md", "Daily scores scheduled-task prompt", "Recreating the scores task", "Read whole (small)"),
 ("docs/API.md", "Read-only public API v1", "API work only", "Read whole (small)"),
 ("README.md", "Repo overview", "Rarely", "Read whole (small)"),
]
BIG = [
 ("index.html", "Football app page shell (v993): HTML + tags; the code is in css/ and js/", "see docs/CODEMAP.md"),
 ("docs/CODEMAP.md", "GENERATED: every css/ js/ file of the app with its functions and classes", "grep -n NAME docs/CODEMAP.md"),
 ("basketball.html", "GENERATED from index.html + css/ + js/; never edit or read", "edit tools/make_basketball.py instead"),
 ("tools/gridiron/src/", "Varsity Bowl mini game source (built into varsity-bowl.html)", "find NAME in docs/CODEMAP.md, grep that file, read 20-40 lines"),
 ("stats.js", "Football MaxPreps stats", "only when the owner asks about player stats"),
 ("ovr.js", "Player overalls (generated)", "never read; rebuild with tools/ovr/update_ovr.py"),
 ("games.js", "Schedules", "grep -n 'School' games.js | cut -c1-200"),
 ("cardfonts.css", "Card fonts as data URLs", "never open"),
 ("claimidx.js", "Claim index (generated)", "grep only"),
]
# History topics: name -> regex matched against headings/bullets
TOPICS = [
 ("Bowl kicking", r"\bkick|field goal|\bFG\b|\bXP\b|punt"), ("Bowl run game", r"\brun\b|handoff|scramble|tackle|juke"),
 ("Bowl pass game", r"\bpass|throw|route|catch"), ("Bowl defense AI", r"defen[cs]e|blitz|coverage|pursuit"),
 ("Bowl playbook/roster", r"formation|playbook|roster|My Team|two-back|H-back"), ("Bowl camera/HUD", r"camera|HUD|scoreboard"),
 ("Cards & packs", r"\bcard|\bpack"), ("Locker/Shop/Me", r"locker|shop|\bMe tab|cosmetic|avatar"),
 ("Leagues & lineups", r"league|lineup"), ("Stats & ranks", r"\bstats?\b|rank"), ("Overalls (OVR)", r"\bOVR\b|overall"),
 ("Tokens/wagers/rewards", r"token|wager|reward|referral"), ("Onboarding/sign-up", r"onboard|sign[- ]?up|tutorial|welcome|intro"),
 ("Basketball", r"basketball|\bbb\b|hoops"), ("Scores & box scores", r"score update|scores|box score"),
 ("Schedules", r"schedule|kickoff time"), ("Logos & schools", r"logo|alias|school"), ("Accounts/Supabase", r"account|supabase|profile|sign[- ]?in"),
 ("Notifications", r"notification|push"), ("iOS/OTA", r"\biOS\b|\bOTA\b|app store|native"), ("Performance", r"perf|slow|speed up|lighter|load time"),
 ("Service worker/PWA", r"sw\.js|service worker|cache|PWA"),
]
def heads(f):
    out = []
    for i, l in enumerate(open(P(f), encoding="utf-8", errors="replace"), 1):
        if l.startswith("#"): out.append((i, l.strip()))
    return out
def section_table(f):
    h = heads(f); n = sum(1 for _ in open(P(f), encoding="utf-8", errors="replace"))
    rows = []
    for k, (i, t) in enumerate(h):
        if not t.startswith("## "): continue
        end = next((j - 1 for j, u in h[k + 1:] if u.startswith("## ") or u.startswith("# ")), n)
        rows.append(f"| {t[3:][:90]} | `sed -n '{i},{end}p' {f}` |")
    return rows

L = ["# DOCMAP: where every piece of knowledge lives (GENERATED)",
 "Do not edit by hand: run `python3 tools/docmap/make_docmap.py` after changing any doc (release-manager does this when shipping).",
 "Rule: open this first, then read ONLY the one section or line it points to. Never cat a big file.", "",
 "## Docs", "| File | Size | What is in it | When | How |", "|---|---|---|---|---|"]
L += [f"| `{f}` | {kb(f)} | {w} | {when} | {how} |" for f, w, when, how in DOCS if os.path.exists(P(f))]
L += ["", "## Big code/data files (never open whole)", "| File | Size | What | How to look |", "|---|---|---|---|"]
L += [f"| `{f}` | {kb(f)} | {w} | {how} |" for f, w, how in BIG if os.path.exists(P(f))]
for f in ("docs/NOTES.md", "docs/HANDOVER.md"):
    if os.path.exists(P(f)):
        L += ["", f"## Sections of {f}", "| Section | Read just this |", "|---|---|"] + section_table(f)
H = "docs/HISTORY.md"
if os.path.exists(P(H)):
    ent = []
    for i, l in enumerate(open(P(H), encoding="utf-8", errors="replace"), 1):
        m = re.match(r"(?:## |- )(v\d+)", l)
        if m: ent.append((i, m.group(1), l.strip()))
    L += ["", "## HISTORY.md topic index (newest first, max 8 per topic)",
          f"{len(ent)} version notes. Read one with `sed -n 'LINEp' {H} | cut -c1-600`. Not listed? `grep -n 'keyword' {H} | cut -c1-200 | tail`.", ""]
    for name, rx in TOPICS:
        hits = [(i, v) for i, v, t in ent if re.search(rx, t, re.I)][-8:][::-1]
        if hits: L.append(f"- **{name}:** " + ", ".join(f"{v} (L{i})" for i, v in hits))
    L += ["", "Latest 10 notes: " + ", ".join(f"{v} (L{i})" for i, v, _ in ent[-10:][::-1])]
L += ["", "## Agents and skills", "- Agents: `.claude/agents/*.md` (router: docs/ROUTING.md). Agent memory: `.claude/agent-memory/<agent>/MEMORY.md`.",
      "- Skills: `.claude/skills/<name>/SKILL.md`: " + ", ".join(sorted(os.listdir(P(".claude/skills")))) if os.path.isdir(P(".claude/skills")) else ""]
_new = "\n".join(L) + "\n"
if not os.path.exists(P("docs/DOCMAP.md")) or open(P("docs/DOCMAP.md")).read() != _new:   # write only when it changed
    open(P("docs/DOCMAP.md"), "w").write(_new)
print("docs/DOCMAP.md", os.path.getsize(P("docs/DOCMAP.md")), "bytes")

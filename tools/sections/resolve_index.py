"""Settle a git conflict in the two shared index files while a state from crawl_state.py is rebased onto main.

    python3 tools/sections/resolve_index.py      (run inside a stopped rebase or cherry-pick; exit 1 = a conflict it does not handle)

The cloud jobs (Supabase states, player stats) rewrite data/sections/index.json and api/v1/index.json all day, so a state commit often
meets a newer copy. Both are lists of sections: the result is the other side's copy plus every section this side has that the other does
not, and for data/sections/index.json this side's 'varsity-crawler' sections win (they are the ones being added). A conflict in a
state's ovr/<id>.json keeps the state commit's copy (built from newer data than the cloud overalls job saw). Anything else in
conflict is left alone and reported."""
import json, subprocess, sys

FILES = ('data/sections/index.json', 'api/v1/index.json')



def state_file(f):
    """A state's own file (its overalls, its API folder, its section/player/roster data): when a state is re-crawled, main holds
    the first crawl's copy and the replayed commit holds the newer one, so the replayed commit wins."""
    if f.startswith('ovr/') and f.endswith('.json') and '/' not in f[4:]:
        return True
    if f.startswith('api/v1/sections/'):
        return True
    return f.endswith('.json') and f.count('/') == 2 and f.split('/')[0] == 'data' and f.split('/')[1] in ('sections', 'players', 'rosters') and not f.endswith('/index.json')

def show(stage, path):
    r = subprocess.run(['git', 'show', ':%d:%s' % (stage, path)], capture_output=True, text=True)
    return json.loads(r.stdout) if r.returncode == 0 and r.stdout.strip() else None


def merge(base, mine):
    """base: the other side's (upstream) copy, mine: the commit being replayed."""
    if not isinstance(base, dict) or not isinstance(mine, dict):
        return base or mine
    out = dict(base)
    for k, v in mine.items():
        if k not in out:
            out[k] = v
        elif isinstance(v, dict) and isinstance(out[k], dict) and k == 'sections':
            for sid, e in v.items():
                if sid not in out[k] or (isinstance(e, dict) and e.get('source') == 'varsity-crawler'):
                    out[k][sid] = e
        elif isinstance(v, list) and isinstance(out[k], list):   # api index: a list of section entries
            ids = {(x.get('section') or x.get('id')) for x in out[k] if isinstance(x, dict)}
            out[k] = out[k] + [x for x in v if isinstance(x, dict) and (x.get('section') or x.get('id')) not in ids]
    return drop_resplit(out)


def drop_resplit(idx):
    """A state split into county regions (tools/sections/regions.json) keeps only its region sections: an old whole-state entry
    that a commit made before the split still carries must not come back through the merge above."""
    try:
        R = json.load(open('tools/sections/regions.json', encoding='utf-8'))
    except Exception:
        return idx
    secs = idx.get('sections') if isinstance(idx, dict) else None
    if isinstance(secs, dict):
        for sid in [s for s, e in secs.items() if isinstance(e, dict) and e.get('source') == 'varsity-crawler' and e.get('state') in R
                    and s not in {r['id'] for r in R[e['state']]['regions']}]:
            del secs[sid]
    return idx


def main():
    bad = [f for f in subprocess.run(['git', 'diff', '--name-only', '--diff-filter=U'], capture_output=True, text=True).stdout.split() if f]
    for f in [f for f in bad if f in FILES]:
        # stage 2 = HEAD (during a rebase or cherry-pick: the upstream main being built on), stage 3 = the state commit being replayed
        up, mine = show(2, f), show(3, f)
        res = merge(up, mine)
        with open(f, 'w', encoding='utf-8') as fh:
            json.dump(res, fh, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
        subprocess.run(['git', 'add', f], check=True)
        print('resolved', f)
    for f in [f for f in bad if state_file(f)]:
        # a state's overalls file: the cloud overalls job rebuilt it from the older data on GitHub, while the state commit being
        # replayed was built by the same code from newer data, so the replayed commit's copy wins
        subprocess.run(['git', 'checkout', '--theirs', '--', f], check=True)
        subprocess.run(['git', 'add', f], check=True)
        print('kept the state run\'s', f)
    left = [f for f in bad if f not in FILES and not state_file(f)]
    if left:
        print('conflicts not handled:', ' '.join(left))
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())

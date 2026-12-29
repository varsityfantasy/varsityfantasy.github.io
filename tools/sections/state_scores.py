"""Final scores for every state, California included (owner Dec 26: one nightly Country run for the whole country, country.yml). Needed since Dec 8, 2026, when the old Supabase crawler stopped
reading MaxPreps' page format; crawl_state.py's states only got new scores when someone re-ran it by hand.

    python3 tools/sections/state_scores.py [ST ...] [--days 5] [--max-minutes 300] [--delay 2] [--dry-run]

Looks in data/sections/<id>.json for games of the last --days days that have no score, picks the fewest team pages that cover them (one
schedule page has a team's whole season, so one page often settles many games), reads those pages with maxpreps.py (robots.txt, one request
at a time, stops at the first 403/429/503) and writes into the section files: scores, moved dates, missing game links, and games that are new
on those pages. It never blanks or removes anything. In a section crawl_state.py owns (source
'varsity-crawler') a game that already has a score or a date keeps it: only empty scores are filled and new games added. Pages that settle the most games come first and the files are saved as it goes, so a run
cut short by --max-minutes keeps its work and the next run does the rest. It only writes data/sections/<id>.json: box scores are read later by
players.py, and upload_storage.py puts the result where the app reads it. Exit code 1 = MaxPreps refused us or its format changed."""
import argparse, collections, datetime, heapq, json, os, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import maxpreps as M  # noqa: E402

OWNED = 'varsity-crawler'
SEASON_START = '2026-08-01'
BATCH = 50


def load(data, states):
    """{section id: section file} for these states (none given = every state; California's sections have no state in the index)."""
    idx = json.load(open(os.path.join(data, 'index.json'), encoding='utf-8'))['sections']
    out = {}
    for sid, e in sorted(idx.items()):
        p = os.path.join(data, sid + '.json')
        if isinstance(e, dict) and ((e.get('state') or 'CA') in states if states else True) and os.path.exists(p):
            out[sid] = json.load(open(p, encoding='utf-8'))
    return out


def waiting(secs, first, last):
    """{game id: game} with no score, dated first..last."""
    return {g['id']: g for d in secs.values() for g in d.get('games', []) if g.get('hs') is None and first <= (g.get('date') or '') <= last}


def late(secs, first, last, rate=0.7, least=4):
    """Re-run list (owner Dec 26: many schools post late, so re-check schools that have not posted yet but normally do).
    {game id: game} dated first..last with no score, or with a score but no box-score link, where one of the two schools usually posts:
    at least `least` of its past games and `rate` of them have a score (for a missing score) or a box-score link (for a missing link)."""
    played, scored, linked = collections.Counter(), collections.Counter(), collections.Counter()
    for d in secs.values():
        for g in d.get('games', []):
            if SEASON_START <= (g.get('date') or '') < last:
                for k in ((g.get('home_id'), g['sport']), (g.get('away_id'), g['sport'])):
                    played[k] += 1
                    if g.get('hs') is not None:
                        scored[k] += 1
                        linked[k] += bool(g.get('url'))
    def usual(k, num, den):
        return den[k] >= least and num[k] >= rate * den[k]
    out = {}
    for d in secs.values():
        for g in d.get('games', []):
            if not first <= (g.get('date') or '') < last:
                continue
            ks = ((g.get('home_id'), g['sport']), (g.get('away_id'), g['sport']))
            if g.get('hs') is None and any(usual(k, scored, played) for k in ks):
                out[g['id']] = g
            elif g.get('hs') is not None and not g.get('url') and any(usual(k, linked, scored) for k in ks):
                out[g['id']] = g
    return out


def pages(secs, games):
    """[(sport, team url, how many still-open games it settles)], most useful first; and how many games no known page covers."""
    url = {(s['id'], sp): u for d in secs.values() for s in d.get('schools', []) for sp, u in (s.get('urls') or {}).items() if M.TEAM_URL_RE.match(u or '')}
    cov, bare = collections.defaultdict(set), 0
    for i, g in games.items():
        ks = [k for k in ((g.get('home_id'), g['sport']), (g.get('away_id'), g['sport'])) if k in url]
        bare += not ks
        for k in ks:
            cov[k].add(i)
    left, out = set().union(*cov.values()), []
    heap = [(-len(v), k) for k, v in cov.items()]
    heapq.heapify(heap)
    while left:
        n, k = heapq.heappop(heap)
        now = len(cov[k] & left)
        if now and now < -n:
            heapq.heappush(heap, (-now, k))
        elif now:
            left -= cov[k]
            out.append((k[1], url[k], now))
    return out, bare


def apply(secs, found, today):
    """Put the games read from MaxPreps into the section files. -> (counts, section ids that changed)."""
    n, changed = collections.Counter(), set()
    for sid, d in secs.items():
        mine = {s['id'] for s in d.get('schools', [])}
        have = {g['id']: g for g in d.get('games', [])}
        owned = d.get('source') == OWNED
        for i, x in found.items():
            if x['home_id'] not in mine and x['away_id'] not in mine:
                continue
            g, scored = have.get(i), x['hs'] is not None and x['as'] is not None
            if g is None:
                # a new game counts only with a score or still ahead: MaxPreps leaves dead unscored copies of moved games behind
                if x['date'] >= SEASON_START and (scored or x['date'] >= today):
                    d['games'].append({k: v for k, v in x.items() if k not in ('ha', 'state') and not (k == 'time' and v == '00:00')})
                    n['added'] += 1; changed.add(sid)
                continue
            new = {}
            if owned and g.get('hs') is not None:
                if x.get('url') and not g.get('url'):   # a box-score link posted late is still taken: it changes no score or date
                    g['url'] = x['url']; n['linked'] += 1; changed.add(sid)
                continue
            if scored:
                # home and away can be swapped on MaxPreps after the game was first saved: match the score to the team, not the slot
                same = g.get('home_id') == x['home_id']
                new.update(hs=x['hs'] if same else x['as'], **{'as': x['as'] if same else x['hs']})
                if x.get('forfeit'):
                    new['forfeit'] = True
            for k in (() if owned else ('date', 'time')):
                if x.get(k) not in (None, '', '00:00') and g.get('hs') is None:   # 00:00 = MaxPreps has no time yet
                    new[k] = x[k]
            if x.get('url') and not g.get('url'):
                new['url'] = x['url']
            diff = {k: v for k, v in new.items() if g.get(k) != v}
            if diff:
                if 'hs' in diff or 'as' in diff:
                    n['scored' if g.get('hs') is None else 'corrected'] += 1
                elif 'date' in diff or 'time' in diff:
                    n['moved'] += 1
                elif 'url' in diff:
                    n['linked'] += 1
                g.update(diff); changed.add(sid)
    return n, changed


def save(data, secs, sids):
    now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    for sid in sids:
        p = os.path.join(data, sid + '.json')
        secs[sid]['synced'] = now
        json.dump(secs[sid], open(p + '.tmp', 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))   # as from_supabase.py
        os.replace(p + '.tmp', p)


def run(a, fetcher=None, today=None, log=print):
    today = today or datetime.date.today()
    secs = load(a.data, set(a.states))
    if not secs:
        log('no section files for %s in %s' % (' '.join(a.states) or 'any state', a.data)); return 1
    games = waiting(secs, (today - datetime.timedelta(days=a.days)).isoformat(), today.isoformat())
    todo, bare = pages(secs, games)
    late_days, late_pages = getattr(a, 'late_days', 0), getattr(a, 'late_pages', 0)
    if late_days > a.days and late_pages:
        # the re-run: older games that schools which normally post have not posted yet; their pages come after tonight's, up to --late-pages
        lg = {i: g for i, g in late(secs, (today - datetime.timedelta(days=late_days)).isoformat(), today.isoformat()).items() if i not in games}
        have = {u for _, u, _ in todo}
        extra = [t for t in pages(secs, {**games, **lg})[0] if t[1] not in have][:late_pages]
        log('re-run: %d older games from schools that normally post (score or box-score link missing); %d more team pages' % (len(lg), len(extra)))
        todo += extra
        games = {**games, **lg}
    log('%d games without a score in the last %d days; %d team pages cover them (%d games have no team page)' % (len(games), a.days, len(todo), bare))
    fetcher = fetcher or M.Fetcher(delay=a.delay, cache=a.cache, max_age_h=a.max_age_h)
    t0, tot, read, stop = time.time(), collections.Counter(), 0, None
    dirty, saved = set(), time.time()
    byp = {sp: [u for s, u, _ in todo if s == sp] for sp in ('fb', 'bb')}   # football first: few pages left this late in the season
    for sp in ('fb', 'bb'):
        for i in range(0, len(byp[sp]), BATCH):
            if a.max_minutes and time.time() - t0 > a.max_minutes * 60:
                stop = 'time limit'; break
            urls = byp[sp][i:i + BATCH]
            # names=set(): read exactly these pages, follow no opponents. All of crawl()'s checks (format, stale copy, refusal) apply.
            _, found, rep = M.crawl(urls, sp, names=set(), max_teams=len(urls), fetcher=fetcher, log=lambda m: log(m) if 'STOPPED' in m or 'trouble' in m or 'REJECTED' in m else None)
            n, changed = apply(secs, found, today.isoformat())
            tot.update(n); read += rep['pages']
            dirty |= changed
            if dirty and not a.dry_run and time.time() - saved > 300:   # every 5 minutes, and once more at the end
                save(a.data, secs, dirty)
                dirty, saved = set(), time.time()
            log('  %s %d/%d pages, %d scores so far' % (sp, min(i + BATCH, len(byp[sp])), len(byp[sp]), tot['scored']))
            if rep['blocked']:
                stop = 'STOPPED: ' + rep['blocked']; break
        if stop:
            break
    if dirty and not a.dry_run:
        save(a.data, secs, dirty)
    st = {sid: e.get('state') or 'CA' for sid, e in json.load(open(os.path.join(a.data, 'index.json'), encoding='utf-8'))['sections'].items() if isinstance(e, dict)}
    for s in sorted({st[sid] for sid in secs}):   # of the games that were waiting: how many have a score now
        ids = {g['id']: g.get('hs') is not None for sid, d in secs.items() if st[sid] == s for g in d['games'] if g['id'] in games}
        log('  %s: %d of %d filled' % (s, sum(ids.values()), len(ids)))
    log('done%s: read %d pages; %d scores filled, %d corrected, %d games moved, %d new games, %d box-score links%s' % (
        ' (%s)' % stop if stop else '', read, tot['scored'], tot['corrected'], tot['moved'], tot['added'], tot['linked'], ' (dry run, nothing saved)' if a.dry_run else ''))
    return 1 if (stop or '').startswith('STOPPED') else 0


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('states', nargs='*', type=str.upper)
    ap.add_argument('--data', default=os.path.join(ROOT, 'data', 'sections'))
    ap.add_argument('--days', type=int, default=5)
    ap.add_argument('--delay', type=float, default=2.0)
    ap.add_argument('--max-minutes', type=float, default=0)
    ap.add_argument('--cache', default=None)
    ap.add_argument('--max-age-h', type=float, default=6)
    ap.add_argument('--late-days', type=int, default=30, help='re-run: also re-check older games, this many days back, that a school which normally posts has not posted yet')
    ap.add_argument('--late-pages', type=int, default=400, help='re-run: at most this many extra team pages a night (0 = no re-run)')
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args(argv)
    return run(a)


if __name__ == '__main__':
    sys.exit(main())

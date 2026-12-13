"""Head coach of every school's football and basketball team, from the MaxPreps staff page (<team url>staff/).

    python3 tools/sections/coaches.py <section id> [...]     (crawl_state.py runs it as its 'coaches' step)

Writes school['coach'] = {'fb': 'First Last', 'bb': 'First Last'} into data/sections/<id>.json. Kept as data only for now (owner Dec 13:
for the Varsity Bowl later). A team whose staff page lists no head coach gets nothing; pages are cached, so a re-run reads only new ones."""
import hashlib, json, os, re, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import maxpreps as M  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
CACHE = os.path.expanduser('~/.varsity-cache/maxpreps')
STAFF_RE = re.compile(r'"initStaffList":(\[.*?\])\s*[,}]')


def head_coach(html):
    m = STAFF_RE.search(html.replace('\\"', '"'))
    if not m:
        return None
    try:
        staff = json.loads(m.group(1))
    except ValueError:
        return None
    for p in staff:
        if (p.get('position') or '').strip().lower() == 'head coach':
            name = ' '.join(x for x in (p.get('userFirstName'), p.get('userLastName')) if x and x.strip()).strip()
            if name:
                return name
    return None


def coach_of(f, url, max_age_h=24 * 14):
    """Head coach on a team's staff page; the answer ('' for none) is cached for two weeks."""
    page = url + 'staff/'
    path = os.path.join(CACHE, hashlib.sha1(page.encode()).hexdigest() + '.coach.json')
    if os.path.exists(path) and time.time() - os.path.getmtime(path) < max_age_h * 3600:
        return json.load(open(path)).get('coach') or None
    if not f.allowed(page):
        raise M.Blocked('robots.txt disallows ' + page)
    name = head_coach(f._open(page))
    os.makedirs(CACHE, exist_ok=True)
    json.dump({'url': page, 'coach': name or ''}, open(path, 'w'))
    return name


def run(sids, delay=1.5, log=print):
    f = M.Fetcher(delay=delay, log=log)
    for sid in sids:
        path = os.path.join(ROOT, 'data', 'sections', sid + '.json')
        d = json.load(open(path, encoding='utf-8'))
        found = tried = 0
        stop = None
        for s in d.get('schools', []):
            if stop:
                break
            for sp, url in sorted((s.get('urls') or {}).items()):
                if sp not in ('fb', 'bb') or not url.endswith('/'):
                    continue
                tried += 1
                try:
                    name = coach_of(f, url)
                except M.NotFound:
                    continue
                except M.Blocked as e:
                    stop = 'STOPPED (%s) after %d team pages' % (e, tried)
                    break
                if name:
                    s.setdefault('coach', {})[sp] = name
                    found += 1
        json.dump(d, open(path + '.tmp', 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))
        os.replace(path + '.tmp', path)
        log('coaches %s: %d head coaches from %d team pages%s' % (sid, found, tried, '; ' + stop if stop else ''))


if __name__ == '__main__':
    run(sys.argv[1:])

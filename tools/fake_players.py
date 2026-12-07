"""The one rule for fake player rows (owner, Dec 7 2026: "Fake rows should be removed and shouldn't even be added in the first place").

MaxPreps box scores and rosters carry rows that are not people: team-total lines ('_ TEAM', 'TEAM RUSHING', 'Team Stats', 'PV Team'),
jersey-only placeholders ('null Player #0', 'Player #21', 'Ethan Player #65'), and junk ('? ?', 'P. ?', '37 37', 'Null Null', '. null').
Every writer of player data imports is_fake() and drops those rows at import; the app mirrors the same rule in JS (FAKE_NAME in index.html,
collect_week.js) and tools/ovr/health.py reports any that reach published data as a hard problem.

Kept on purpose (real people): 'Cooper Null', 'Ali Amanullah', 'Kade Teamer', 'Giovanni Teames', 'Ty Teams', 'Evan Lindstat',
'Josef Wolff_', initials-only names ('C D', 'S. T', 'C. Null': schools that list initials), 'Trent Player' (Player is a real surname, so '<first> Player' stays unless the first word is the school's own name).
Run this file to self-test: python3 tools/fake_players.py"""
import re

# a whole-word 'team' anywhere ('_ TEAM', 'Team Stats', 'T. Team', 'PV Team', '"Team" losses'); 'Teams'/'Teamer'/'Teames' do not match
_TEAM = re.compile(r'(?<![A-Za-z])team(?![A-Za-z])', re.I)
# jersey placeholders: 'Player #21', 'null Player #0', 'Team Player #98', 'Player #Unknown'; and names that start with the word Player
_PLAYER = re.compile(r'(?<![A-Za-z])player\s*#|^\W*player(?![A-Za-z])', re.I)
# whole-row totals / labels
_LABEL = re.compile(r'^\W*(totals?|team totals?|opponents?|unknown(\s+player)?|tba|tbd|n/?a)\W*$', re.I)
# words that are never a real name on their own
_JUNK = {'null', 'undefined', 'none', 'nan', 'unknown', 'player', 'team', 'tba', 'tbd', 'na'}


def is_fake(name, school=None):
    """True when a player row's name is not a real person. school (optional): the row's school, to catch '<School> Player'."""
    if name is None:
        return True
    n = str(name).strip()
    if not n:
        return True
    if _TEAM.search(n) or _PLAYER.search(n) or _LABEL.match(n):
        return True
    toks = n.split()
    words = [re.sub(r'[^A-Za-z]', '', t).lower() for t in toks]
    if words[0] in ('null', 'undefined'):            # 'null Player #3', 'null Smith': MaxPreps' missing first name
        return True
    real = [w for w in words if w and w not in _JUNK]
    if not real:                                        # '? ?', '37 37', 'Null Null', '. null', '_'
        return True
    if any(set(t) <= set('?.') and '?' in t for t in toks):   # an unknown part ('P. ?', '?. ?', 'Jose ?'); '?' inside a word is a lost accent, kept
        return True
    if school and len(toks) == 2 and words[1] == 'player':   # 'Bradwell Player' at Bradwell Institute
        sw = re.sub(r'[^a-z]', '', str(school).split()[0].lower()) if str(school).split() else ''
        if sw and words[0] == sw:
            return True
    return False


if __name__ == '__main__':
    fake = ['null Player #0', '_ TEAM', '_ Player #21', '_. Player #21', 'Player #21', ' Player #41', 'null Player #Unknown', 'Player #Unknown',
            'TEAM TEAM', 'Team Stats', 'TEAM RUSH', 'TEAM RUSHING', 'T. Team', 'PV Team', '* Team', '2026 TEAM', 'Team Player', 'Team Play',
            'Team Adjustments', 'Team stats entry', 'Our Team', 'Offense Team', '"Team" losses/incompletions/Fumbles', 'Team (Bad snaps, etc.)',
            'Unknown Player', 'Player Player', 'Player A', 'Player B', 'Ethan Player #65', 'Team Player #98', '? ?', 'P. ?', 'L. ?', '37 37',
            'Null Null', '. null', 'null', '', None, '_', 'Totals', 'Team Totals', 'TOTAL', 'undefined', 'null Smith', 'Jose ?', '?. ?', '- -', '76 76', '3. 37', '.. null', 'Player 21', 'player unknown']
    real = ['Cooper Null', 'Ali Amanullah', 'Kade Teamer', 'Giovanni Teames', 'Ty Teams', 'Evan Lindstat', 'Josef Wolff_', 'Trent Player',
            'Gabriel Player', 'Hezekiah Manuel', "D'Andre O'Neal", 'J.J. Watt', 'Jos? Garcia', 'Teamon Smith', 'Steam Jones', 'Al Li', 'Bo Xu', 'C D', 'S. T', 'Z. G.', 'C. Null', 'E. Na', 'A. A.', 'C. .']
    bad = [n for n in fake if not is_fake(n)] + [n for n in real if is_fake(n)]
    assert is_fake('Bradwell Player', 'Bradwell Institute') and not is_fake('Bradwell Player')
    print('ok' if not bad else 'WRONG: %r' % bad)

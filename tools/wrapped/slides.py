# Slide templates: the design's own markup with the player's values in place of Zed's (run by build.py; the values come from slides.js).
def tail(t, i):
    """the wipes and flash that close every slide"""
    return t[t.index('<div aria-hidden="true" class="wipeA"', i):]


def s1(t):
    t = marq(t, 'INT INT INT', 'mq1')
    t = sub1(t, 'How many interceptions did you have?', '{{ qQ }}')
    b = re.search(r'<button onClick="\{\{ q3 \}\}".*?</button>', t).group(0)
    one = b.replace('{{ q3 }}', '{{ o.pick }}').replace('animation-delay: 0.71s', 'animation-delay: {{ o.d }}s').replace('font-size: 44px', 'font-size: {{ o.fs }}px').replace('{{ qStyle3 }}">3<', '{{ o.style }}">{{ o.v }}<')
    return re.sub(r'<button onClick="\{\{ q3 \}\}".*?(</button>)(?=</div>)', lambda m: '<sc-for list="{{ qO }}" as="o" hint-placeholder-count="3">' + one + '</sc-for>', t, count=1)


def s2(t):
    t = sub1(t, 'INTERCEPTIONS · SAN DIEGO SECTION', '{{ rkHead }}')
    t = sub1(t, '">{{ rkHead }}', '; {{ rkHeadStyle }}">{{ rkHead }}')
    t = sub1(t, 'line-height: 0.85; color: #0B0B0D">#1</div>', 'line-height: 0.85; color: #0B0B0D; {{ rkBigStyle }}">{{ rkBig }}</div>')
    t = sub1(t, 'NOBODY HAD MORE.', '{{ rkLine }}')
    t = re.sub(r'449 players picked one off[^<]*', '{{ rkTxt }}', t)
    t, n = re.subn(r'color: #F3DE9A">#8 IN ALL OF CALIFORNIA', 'color: #F3DE9A; {{ rkPillStyle }}">{{ rkPill }}', t)
    assert n == 1
    return t


def pops(t, first, lst, a, b, fs):
    """a row of `pop` number + label cells -> one repeated cell"""
    i = t.index('<div class="pop"', t.index(first)); j = t.index('</div></div>', i) + 12
    c = t[i:j]
    c = re.sub(r'animation-delay: [\d.]+s', 'animation-delay: {{ t.d }}s', c)
    c = re.sub(r'font-size: %dpx' % fs, 'font-size: {{ t.fs }}px' if fs != 64 else 'font-size: 64px', c)
    c = re.sub(r'">[^<>]+</div><div', '">{{ t.v }}</div><div', c, count=1)
    c = re.sub(r'">[^<>]+</div></div>$', '">{{ t.l }}</div></div>', c)
    e = i
    while t.startswith('<div class="pop"', e):
        e = t.index('</div></div>', e) + 12
    return t[:i] + '<sc-for list="{{ %s }}" as="t" hint-placeholder-count="3">' % lst + c + '</sc-for>' + t[e:]


def s3(t):
    t = marq(t, '614 48 8 37', 'mq3')
    t = sub1(t, 'YOUR SEASON IN NUMBERS</div>', '{{ snHead }}</div>')
    t = sub1(t, 'color: transparent">{{ cYds }}</div>', 'color: transparent; {{ sn0Style }}">{{ sn0 }}</div>')
    t = sub1(t, '>RECEIVING YARDS<', '>{{ sn0l }}<')
    t = pops(t, 'grid-template-columns: repeat(3', 'snRest', 0, 0, 52)
    t = sub1(t, 'grid-template-columns: repeat(3, minmax(0, 1fr));', '{{ snCols }}')
    return sub1(t, 'Offense. Defense. Did you ever actually sit down?', '{{ snTxt }}')


def s4(t):
    t = marq(t, 'BALL HAWK', 'mq4')
    t = sub1(t, 'color: transparent">THE<br>BALL<br>HAWK</div>', 'color: transparent; {{ tyStyle }}">THE<br>{{ tyA }}<br>{{ tyB }}</div>')
    t = re.sub(r'Catches it on offense\.[^<]*', '{{ tyTxt }}', t)
    t = sub1(t, 'margin-top: 8px">BISHOP&#39;S TEAM LEADER IN</div>', 'margin-top: 8px; {{ tyLhStyle }}">{{ tyLh }}</div>')
    i = t.index('<div class="pop"'); j = t.index('</div>', i) + 6; c = t[i:j]
    e = t.rindex('INTERCEPTIONS</div>') + len('INTERCEPTIONS</div>')
    c = c.replace('animation-delay: 0.99s', 'animation-delay: {{ g.d }}s').replace('>CATCHES<', '>{{ g.l }}<')
    return t[:i] + '<sc-for list="{{ tyLead }}" as="g" hint-placeholder-count="4">' + c + '</sc-for>' + t[e:]


def s5(t):
    t = sub1(t, 'color: #FFFFFF">EVERY TD.<br><span style="', 'color: #FFFFFF; {{ moAStyle }}">{{ moA }}<br><span style="{{ moBStyle }} ')
    t = sub1(t, '>EVERY PICK.</span>', '>{{ moB }}</span>')
    i = t.index('<div class="rise" style="animation-delay: 0.40s; display: grid'); e = t.index('<div aria-hidden="true" class="wipeA"')
    row = ('<sc-for list="{{ moRows }}" as="r" hint-placeholder-count="11"><div class="rise" style="display: grid; grid-template-columns: 52px minmax(0, 1fr) auto 18px; align-items: center; gap: 8px; border-bottom: 1px solid rgba(255,255,255,0.07); {{ r.st }}">'
           '<div style="font-family: \'Barlow Condensed\', sans-serif; font-weight: 700; font-size: 11px; letter-spacing: 0.08em; color: #9C927A; text-align: left">{{ r.d }}</div>'
           '<div style="font-family: Anton, sans-serif; font-size: 15px; letter-spacing: 0.04em; color: #FFFFFF; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; {{ r.os }}">{{ r.o }}</div>'
           '<div style="display: flex; gap: 4px; justify-content: flex-end"><sc-for list="{{ r.c }}" as="b" hint-placeholder-count="1"><span class="pop" style="display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; height: 20px; border-radius: 10px; white-space: nowrap; font-family: Anton, sans-serif; font-size: 11px; {{ b.s }}">{{ b.t }}</span></sc-for></div>'
           '<div style="font-family: Anton, sans-serif; font-size: 13px; {{ r.rs }}">{{ r.r }}</div></div></sc-for></div>\n</div>\n')
    return t[:i] + row + t[e:]


def s6(t):
    t = marq(t, '37-36 37-36', 'mq6')
    t = sub1(t, 'color: #DCE6FF">OCT 2 · VS COASTAL ACADEMY</div>', 'color: #DCE6FF; {{ bgHeadStyle }}">{{ bgHead }}</div>')
    t = sub1(t, 'white-space: nowrap; color: #FFFFFF">W 37–36</div>', 'white-space: nowrap; color: #FFFFFF; {{ bgBigStyle }}">{{ bgBig }}</div>')
    t = re.sub(r'Won by ONE\.[^<]*', '{{ bgTxt }}', t)
    t = pops(t, 'grid-template-columns: repeat(4', 'bgRest', 0, 0, 50)
    return sub1(t, 'grid-template-columns: repeat(4, minmax(0, 1fr));', '{{ bgCols }}')


def s7(t):
    t = sub1(t, 'color: #FFFFFF">RECEIVING YARDS</div>', 'color: #FFFFFF">{{ brH }}</div>')
    t = sub1(t, 'justify-content: space-between; gap: 6px', 'justify-content: space-between; {{ brGap }}', 2)
    t = sub1(t, 'font-size: 10px; color: #9C927A">{{ b.o }}', 'font-size: 10px; min-width: 0; color: #9C927A; {{ b.os }}">{{ b.o }}')
    t = sub1(t, '<div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end;', '<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end;')
    t = sub1(t, 'color: #B8AB86"><span', 'color: #B8AB86; {{ brDotStyle }}"><span')
    t = sub1(t, 'GAMES WITH A PICK', '{{ brDot }}')
    return sub1(t, 'Coastal Academy is still thinking about Oct 2.', '{{ brTxt }}')


def s8(t):
    t = marq(t, 'MAYE TO HORNBY', 'mq8')
    t = sub1(t, 'color: #FFFFFF">AMAREE MAYE</div>', 'color: #FFFFFF; {{ lkStyle }}">{{ lkA }}</div>')
    t = sub1(t, 'color: transparent">ZED HORNBY</div>', 'color: transparent; {{ lkStyle }}">{{ lkB }}</div>')
    t = pops(t, 'grid-template-columns: repeat(2', 'lkV', 0, 0, 64)
    return re.sub(r'In the 9 games Maye threw[^<]*', '{{ lkTxt }}', t)


def s9(t):
    t = sub1(t, 'BISHOP&#39;S KNIGHTS', '{{ tmH }}')
    t = sub1(t, 'color: #FFFFFF">7–4</div>', 'color: #FFFFFF; {{ tmRecStyle }}">{{ tmRec }}</div>')
    t = sub1(t, 'color: #F0D9DC">IN YOUR 11 GAMES', 'color: #F0D9DC; {{ tmRecStyle }}">{{ tmSub }}')
    t = sub1(t, '<div style="display: flex; gap: 5px">', '<div style="display: flex; {{ tmGap }}">')
    t = sub1(t, 'width: 24px; height: 30px', 'height: 30px')
    t = sub1(t, 'color: transparent">38%</div>', 'color: transparent; {{ tmPcStyle }}">{{ tmPc }}</div>')
    return re.sub(r'of Bishop&#39;s receiving yards were yours[^<]*', '{{ tmTxt }}', t)


def cmp(t):
    t, n = re.subn(r'(font-size: 13px; color: #E9D49A">)[^<]*(</div><div class="rise" style="[^"]*font-size: 26px; letter-spacing: 0\.04em; color: #F3DE9A)">ZED <span style="color: #8E8676">VS</span> <span style="color: #FFFFFF">[^<]*</span></div>(<div class="rise" style="[^"]*font-size: 12px; color: #9C927A)">[^<]*</div>(<div class="rise" style="[^"]*margin-bottom: 8px">)[^<]*</div>',
                   lambda m: m.group(1) + '{{ cpH }}' + m.group(2) + '; {{ cpNameStyle }}">{{ cpA }} <span style="color: #8E8676">VS</span> <span style="color: #FFFFFF">{{ cpB }}</span></div>' + m.group(3) + '; {{ cpSubStyle }}">{{ cpSub }}</div>' + m.group(4) + '{{ cpTxt }}</div>', t)
    assert n == 1, n
    i = t.index('<div class="rise" style="animation-delay: 0.50s; display: grid'); e = t.index('<div aria-hidden="true" class="wipeA"')
    j = t.index('<div class="rise" style="animation-delay: 0.62s; display: grid', i); c = t[i:j]
    c = sub1(c, 'animation-delay: 0.50s; display: grid; grid-template-columns: 46px minmax(0, 1fr) 46px;', 'display: grid; {{ r.st }}')
    c = sub1(c, 'text-align: left">48<', 'text-align: left">{{ r.a }}<')
    c = sub1(c, '>CATCHES<', '>{{ r.l }}<')
    c, n = re.subn(r'animation-delay: 0\.60s; transform-origin: 100% 50%; width: \d+%;', 'transform-origin: 100% 50%; {{ r.sa }}', c); assert n == 1
    c, n = re.subn(r'animation-delay: 0\.60s; transform-origin: 0% 50%; width: \d+%;', 'transform-origin: 0% 50%; {{ r.sb }}', c); assert n == 1
    c, n = re.subn(r'text-align: right">\d+<', 'text-align: right">{{ r.b }}<', c); assert n == 1
    return t[:i] + '<sc-for list="{{ cpRows }}" as="r" hint-placeholder-count="5">' + c + '</sc-for></div>\n</div>\n' + t[e:]


for k, fn in ((1, s1), (2, s2), (3, s3), (4, s4), (5, s5), (6, s6), (7, s7), (8, s8), (9, s9), (10, cmp), (11, cmp), (12, cmp)):
    slide(k, fn)

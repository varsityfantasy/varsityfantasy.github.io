"""Install the black hole map plugin (tools/obsidian/black-hole/) and the dark gold graph theme into the owner's vault.

    python3 tools/obsidian/install_black_hole.py ["/path/to/vault"]     (default: ~/Documents/Varsity Maps)

Copies the plugin to <vault>/.obsidian/plugins/varsity-black-hole/, lists it in community-plugins.json, writes the
CSS snippet varsity-space.css (Obsidian's own graph view in black/gold) and turns it on. Run again after editing the
plugin, then in Obsidian: Settings > Community plugins > reload (or restart Obsidian).
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _vaultio import open, _open  # noqa: E402,A001  (files are written only when changed)
VAULT = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Documents/Varsity Maps')
OB = os.path.join(VAULT, '.obsidian')
ID = 'varsity-black-hole'
SNIPPET = """/* Varsity space: Obsidian's graph view in black and gold (tools/obsidian/install_black_hole.py) */
.workspace-leaf-content[data-type="graph"] .view-content, .graph-view-container {
  background: radial-gradient(ellipse at 50% 50%, #17130e 0%, #060606 55%, #000 100%) !important; }
.graph-view.color-fill { color: #e9e4d8; }
.graph-view.color-fill-focused { color: #ffd27a; }
.graph-view.color-fill-highlight { color: #ffc23d; }
.graph-view.color-fill-tag { color: #8fd3ff; }
.graph-view.color-fill-attachment { color: #9a9a9a; }
.graph-view.color-fill-unresolved { color: #555; }
.graph-view.color-line { color: rgba(255, 255, 255, 0.10); }
.graph-view.color-line-highlight { color: #ffc23d; }
.graph-view.color-text { color: #d8d4cc; }
.graph-view.color-arrow { color: rgba(255, 255, 255, 0.25); }
.graph-view.color-circle { color: #ffc23d; }
"""


def load(p, default):
    try:
        return json.load(open(p))
    except (OSError, ValueError):
        return default


def main():
    if not os.path.isdir(OB):
        sys.exit('No Obsidian vault at %s' % VAULT)
    dst = os.path.join(OB, 'plugins', ID)
    os.makedirs(dst, exist_ok=True)
    for f in ('main.js', 'manifest.json', 'styles.css'):
        with _open(os.path.join(HERE, 'black-hole', f), encoding='utf-8') as src:
            open(os.path.join(dst, f), 'w', encoding='utf-8').write(src.read())
    cp = os.path.join(OB, 'community-plugins.json')
    ids = load(cp, [])
    if ID not in ids:
        json.dump(ids + [ID], open(cp, 'w'), indent=2)
    os.makedirs(os.path.join(OB, 'snippets'), exist_ok=True)
    open(os.path.join(OB, 'snippets', 'varsity-space.css'), 'w').write(SNIPPET)
    ap = os.path.join(OB, 'appearance.json')
    a = load(ap, {})
    a['theme'] = 'obsidian'
    if 'varsity-space' not in a.setdefault('enabledCssSnippets', []):
        a['enabledCssSnippets'].append('varsity-space')
    json.dump(a, open(ap, 'w'), indent=2)
    print('installed', ID, 'and the varsity-space graph theme into', VAULT)


if __name__ == '__main__':
    main()

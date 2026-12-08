"""Shared by the vault tools: an open(...) that writes a text file only when its text changed, so rebuilding the vault
does not fire false "edited" shooting stars on the black hole map (it reacts to every real file change)."""
import builtins
import os

_open = builtins.open


class _Note:
    """Collects what is written; on close (or when dropped, for open(p, 'w').write(s)) saves it only if it differs."""
    def __init__(self, path, enc):
        self.path, self.enc, self.buf = path, enc or 'utf-8', []

    def write(self, s):
        self.buf.append(s)

    def close(self):
        if self.buf is None:
            return
        new, self.buf = ''.join(self.buf), None
        if os.path.exists(self.path):
            with _open(self.path, encoding=self.enc) as f:
                if f.read() == new:
                    return
        with _open(self.path, 'w', encoding=self.enc) as f:
            f.write(new)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()

    __del__ = close


def open(path, mode='r', *a, **k):   # noqa: A001
    if 'w' in mode and 'b' not in mode:
        return _Note(str(path), k.get('encoding'))
    return _open(path, mode, *a, **k)

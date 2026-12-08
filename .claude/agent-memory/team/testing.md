# Testing (team lessons)
- Playwright: launch Chrome with executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' (the bundled headless shell may be missing); WebKit is installed. Wait ~5 s before screenshots (basketball renders at ~3.4 s).
- Pixel check for "nothing changed": tools/cleanup/shots.py on before + after previews, then diff2.py (~127 screens, noise-aware).

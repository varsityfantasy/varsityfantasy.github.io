---
name: ios-ota-update
description: Make sure a new code file or change reaches the iOS app (OTA updates).
---

# iOS OTA
- The iOS app downloads files listed in `ota-files.txt` whenever `sw.js` CACHE goes up and runs them next launch (`native/launcher.html`, 'OTA' block in index.html).
- A NEW code file the app loads MUST be added to `ota-files.txt` or the app never gets it without an App Store build.
- index.html contains an `APP_BUILD=` check against downloaded files: keep the `'APP_BUILD='` match intact (do not hardcode a number there).
- Always bump the version (ship-release). Check `wc -c sw.js` is not 0.

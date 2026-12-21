# ios-engineer lessons
- The app never downloads code (App Review 2.5.2, after the Dec 2026 4.3(a) rejection): only the data files in the 'Live data' block of app.html refresh live. See skill ios-live-data.
- Any file the app loads must be copied by native/build-www.sh. The old updater hid that jerseys.js, usmap.js, secmap.js, flyover, art/, wrapped/ and Hoops Battle were never bundled.
- stats.js ends with a line of code after its JSON: cut out the one `window.NAME=` line, never "up to the last ;".

# ios-engineer lessons
- v993: css/ and js/ files are joined into index.html by tools/build_index.py, so they need NO ota-files.txt line. APP_BUILD is set in app.html and carried into index.html (the OTA check looks for 'APP_BUILD=' there).

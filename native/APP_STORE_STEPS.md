# Send Varsity to the App Store

For whoever owns the Apple Developer account. You need a Mac with Xcode and the account that owns the "Varsity Fantasy" record in App Store Connect. The words for the listing, the review notes and the reply to Apple are in `docs/appstore/`.

## 1. Open the project
The Xcode project is in `native/ios` and already holds the current app. Get the repo (Code > Download ZIP, or `git pull`), then double-click `native/ios/App/App.xcodeproj`. No Node and no `npm install` needed: the ad and haptics plugins are stored in `native/ios/Plugins`. If you ever run `npm run sync`, it rewrites `CapApp-SPM/Package.swift`: set both plugin paths back to `../../Plugins/...` before building.

To keep one folder on your Mac current, run `sh native/ios/keep-updated.sh` in it once.

## 2. Check these in Xcode
1. **App** (blue icon) > **Signing & Capabilities**: choose your Team. Bundle Identifier is `com.varsityfantasy.app`. Push Notifications should be listed.
2. **General**: Version `2.0`, Build `8`. The last upload was build 2; every upload needs a higher number.
3. iPhone only, portrait only. iPads run it in an iPhone-size window, which is how Apple looked at it last time.

## 3. Test on a real iPhone before you archive
Plug in the phone, press Run, and use two accounts that are yours (not other people's).
- Sign up, sign in, sign out, delete an account (Settings > Delete my account).
- With account A report and block account B. B's chat, notes and trades should disappear for A. The report should show in the admin page.
- Add a profile photo. A photo in a football uniform should go live by itself within a few minutes. Any other photo should wait in the admin page for you.
- Play > Varsity Bowl, and in basketball Play > Hoops Battle: both should fill the screen when you turn the phone, and touches should land where you tap.
- "Watch a sponsor": close the ad early. You should see one message and no second ad. No tracking question should appear anywhere.
- Alerts are on in build 8. Don't upload it until the Apple key check says `ok` (`tools/push/README.md`, "Is the Apple key in?"). Turn alerts on in Settings > Notification settings, lock the phone, then have your second account send you a trade offer in a league you share: the alert should arrive within a minute or two, unless quiet hours are on (9 PM to 8 AM unless you changed them). A phone that ran build 7 won't be asked on its own, so use Settings there.
- Share a card or an invite.
- In the iPad simulator, open each of the five tabs once.

## 4. Archive and upload
Top bar: **Any iOS Device (arm64)**. **Product > Archive**, then **Distribute App > App Store Connect > Upload**. In the Organizer, right-click the archive > **Generate Privacy Report** and compare it with the App Privacy answers. After 5 to 30 minutes the build shows in TestFlight: install it and repeat the sign-in, push and ad checks there, because TestFlight uses Apple's live push server.

## 5. App Store Connect
- Description, subtitle, keywords: `docs/appstore/listing.md`. Screenshots: `docs/appstore/screenshots.md`.
- Privacy policy URL: `https://varsityfantasy.com/#privacy`
- Age rating: answer from what is in the iPhone app. Token wagers, parlays and buy-ins are not in it.
- App Privacy: email, name, user ID, device ID, photos, gameplay content, other user content, product interaction, crash data and performance data, plus what Google's ads collect. Not used for tracking.
- App Review notes and demo login: `docs/appstore/review-notes.md`. Put the login only in App Store Connect, never in this repo (it is public).
- Reply to the 4.3(a) rejection: `docs/appstore/apple-reply.md`.
- Choose build 8, then **Submit for Review**.

## What updates by itself and what needs a new build
Scores, stats, overalls and other data refresh in the app as JSON. Any change to screens or code needs a new build: the app never downloads code. After a push to `main`, `.github/workflows/ios_app_files.yml` recopies the app into the Xcode project. By hand: `cd native && sh build-www.sh && cp -r www/. ios/App/App/public/`. Then raise the Build number.

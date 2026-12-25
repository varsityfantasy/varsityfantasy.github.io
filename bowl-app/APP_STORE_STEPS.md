# Varsity Bowl: App Store steps (on your Mac)

> **Do not submit this.** Owner decision, 2026-12-24: Varsity Bowl is never a separate App Store app; it lives inside Varsity. This folder is kept only until the Bowl branches are merged, then it can be deleted.

Everything for the standalone game lives in `bowl-app/`. The Varsity Fantasy app in `native/` is untouched.

## 1. Build the Xcode project (once)
1. `cd bowl-app && npm install`
2. `npx cap add ios`
3. In `ios/App/App/Info.plist` add:
   - `GADApplicationIdentifier` = your AdMob **app id** (test id while testing: `ca-app-pub-3940256099942544~1458002511`)
   - `NSUserTrackingUsageDescription` = `This lets us show you ads. You can say no and still play.`
   - `UISupportedInterfaceOrientations` = landscape only (the game is a landscape game)
4. Put your 1024x1024 icon in `ios/App/App/Assets.xcassets/AppIcon.appiconset` (no transparency).
5. `npm run ios` opens Xcode. Pick your Team under Signing & Capabilities, bundle id `com.varsityfantasy.bowl`, press Run on a phone.

## 2. Updates (nothing to do)
Every launch the app checks varsityfantasy.com/sw.js for a newer build number. The existing "bump `CACHE` in sw.js on every push" rule is the update signal. When it is higher than what the app has, the app downloads the new game files and uses them next launch. Only native changes (icon, plugins, permissions) need a new App Store build.

## 3. Ads
- Test ads show until you set real ids. In `tools/gridiron/bowl-ads.js` replace the interstitial id and set `test:false`; use your real app id in Info.plist.
- AdMob: add the app, create an **Interstitial** ad unit (iOS).
- Ads are non-personalized and teen-rated; one interstitial after a finished game, never after the first game, at most one per 3 minutes.

## 4. App Store Connect
- New App: name Varsity Bowl, bundle id com.varsityfantasy.bowl.
- Privacy Policy URL: https://varsityfantasy.com/bowl/privacy.html
- Support URL: https://varsityfantasy.com/bowl/support.html
- Category: Games > Sports. Age rating: answer honestly (ads on, no gambling, no user-generated content). 
- App Privacy: "Data Used to Track You" none if you keep non-personalized ads, but "Device ID" and "Advertising Data" are collected by AdMob for third-party advertising: declare them.
- Review notes (important after the first app's spam rejection): "Varsity Bowl is a separate, original football game with its own gameplay, icon and listing. It is not a copy of or a wrapper around another app of ours. It works offline; online 1v1 is optional. No login required. Player names and stats come from publicly reported high school results."
- Screenshots: landscape iPhone screenshots.

## Online mode (login with your Varsity Fantasy account)
The ONLINE MODE tile opens varsityfantasy.com/?vbapp=1: a locked-down view with only sign-in and Varsity Bowl (no fantasy app, packs or leagues). Players sign in with the same email and password as Varsity Fantasy, play with the cards they packed there, and their Bowl saves follow the account. The panel also has SIGN OUT and DELETE MY ACCOUNT (Apple requires in-app deletion).
- Packs are opened in the Varsity Fantasy app; Bowl only uses the cards. Say so in the review notes.
- Give Apple a **demo account** (email + password with some cards) in App Store Connect > App Review Information.
- Contact email everywhere: ariborkar@varsityfantasy.com

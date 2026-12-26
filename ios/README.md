# Morfana for iPhone

The Morfana beta as an app. All pages, the 3D avatar and the hairstyles are inside, so it works without a server. Only some feed photos come from the internet.

## Install on a phone

You need a Mac with Xcode and an Apple ID.

1. Open `ios/Morfana.xcodeproj` in Xcode.
2. Xcode → Settings → Accounts: add your Apple ID.
3. Click **Morfana** at the top of the file list → **Signing & Capabilities** → **Team**: pick your name.
4. Connect the iPhone with a cable, unlock it and tap **Trust**.
5. Pick the iPhone in the list at the top of the window and press ▶.
6. The first time, the phone asks for two permissions:
   - Settings → Privacy & Security → **Developer Mode**: turn it on, the phone restarts.
   - Settings → General → **VPN & Device Management** → your Apple ID → **Trust**.

For another phone, repeat steps 4–6. If Xcode says that the bundle identifier is not available, change `app.morfana.beta` in Signing & Capabilities to something of your own.

With a free Apple ID the app stops opening after 7 days, press ▶ again to renew it. At most 3 phones can be registered. With the paid Apple Developer Program, an install lasts up to a year, and TestFlight can send the app by link.

To show the app to the next person from the first screen: Profile → Settings → **Start the demo again**.

Don't commit the Team that Xcode writes into `project.pbxproj`: this repository is public.

## How it works

- `copy-web.sh` runs on every build and copies `beta.html`, `css`, `js`, `avatar`, `media`, `fonts` and `icons` into the app. Change the prototype, press ▶, and the app is up to date.
- `BundleFiles.swift` serves these files to the web view as `morfana://app/…`.
- `WebController.swift` is the web view, the colour of the clock, and the share menu for pictures and videos.

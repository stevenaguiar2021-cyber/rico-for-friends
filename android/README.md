# RicoBot for Android

A full-screen Android app for your RicoBot. RicoBot itself runs in your GitHub codespace (Android can't run the
Claude and ChatGPT engines), and the app is its window: the gold face icon, no browser bars, the microphone for voice,
and file uploads.

## Get it

Every push that touches `android/` builds the app on GitHub: open the repo's **Releases** on your phone or tablet,
tap the newest **RicoBot.apk** and install it. Android asks once to allow installs from your browser.

## First run

Paste the pairing link from your codespace's welcome message (it ends in `/pair#code=…`). If the codespace's
port 3000 is Private, GitHub asks you to sign in once inside the app. Long-press the app icon and pick
**Change server** to connect to a different RicoBot later.

## Signing

Sideload builds are signed with `app/rico-dev.keystore`, a shared development key kept in the repo on purpose so
every build installs over the last one. It is not a secret and must not be used for the Play Store. For Play, save
an upload key as the repo secrets `RICO_UPLOAD_KEYSTORE_B64`, `RICO_UPLOAD_PASSWORD` and `RICO_UPLOAD_ALIAS`; the
workflow then signs with it instead.

## Build locally

Needs JDK 17 and the Android SDK: `cd android && ./gradlew assembleRelease`.

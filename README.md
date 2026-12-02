<div align="center">

<img src="public/app-icon.svg" alt="RicoBot" width="120">

# RicoBot

**Your own team of AI bots, on your iPad, Android tablet or phone.**

</div>

## Get your own RicoBot (about 15 minutes)

You need a free GitHub account, and a Claude or ChatGPT account to power the bots.

1. **Create your RicoBot:** open https://codespaces.new/stevenaguiar2021-cyber/rico-for-friends and tap
   **Create codespace**. The first build takes 10–15 minutes. It runs on your own GitHub account and free hours.
2. **Get your link:** when it's ready, the terminal shows a link ending in `/pair#code=…` (it lasts an hour; type
   `bash deploy/codespace/welcome.sh` for a new one).
3. **Open it:**
   - **Android:** install the app from
     https://github.com/stevenaguiar2021-cyber/rico-for-friends/releases/latest/download/RicoBot.apk (allow
     installs from your browser once), open it, paste the link and tap Connect.
   - **iPad or iPhone:** open the link in Safari, then Share → Add to Home Screen.
4. **Sign in** inside RicoBot with your own ChatGPT or Claude account. Your Rico Crew team (Scout, Designer, Builder,
   Guard and Research) is already there.

**Every day:** open your codespace on GitHub first (that starts RicoBot), then the app. Stop the codespace when
you're done to save free hours. Never share your pairing link or sign-in codes, and only connect the app to your own
codespace.


RicoBot is a renamed and restyled copy of [OpenMausBot](https://github.com/milind-soni/OpenMausBot)
(Apache License 2.0). Every bot in the sidebar is a real AI agent — Claude, Codex or Grok running on your
own computer — with its own model, computer and connected apps. You talk to them like contacts, watch
them work and approve what matters.

Everything MausBot does still works; what changed is the name and the look. The original README,
with the full feature list, is in [docs/UPSTREAM-README.md](docs/UPSTREAM-README.md).

## What's different from MausBot

- **Name.** The app, its windows, menus, messages in all 16 languages, the default bot, the web app's
  Home Screen name and the desktop installers say RicoBot. Internal code names (`openmausbot` packages,
  the `openmausbot` command, `omb-` settings keys, data folders) are unchanged, so nothing underneath
  had to move.
- **Rico's look, on by default.**
  - *Rico Porcelain* (light): a white page, a warm grey sidebar, system type (SF on Apple devices, Roboto on
    Android) and one gold accent from the app icon. Frosted-glass composer and menus.
  - *Rico Night* (dark): warm black lit in the icon's gold.

  With **Settings → Appearance → System** (the default for a new install) RicoBot follows the device between
  Porcelain by day and Night after dark. Every text/background pair passes WCAG AA (`pnpm check:contrast`). The
  earlier RicoBot Ink and Flash looks and MausBot's skins are all still there.
- **3D mascots: the Rico Crew.** Six original characters, modelled and lit in 3D, each with a texture and one
  gold accessory that shows its job: **Rico** the friendly Bigfoot (the Chief), **Glo** the lantern sprite
  (Scout), **Kami** the chameleon (Designer), **Bolt** the beaver (Builder), **Spike** the hedgehog (Guard) and
  **Lux** the axolotl (Research). They blink, smile and bounce with the bot's mood. How they are made, and the
  rules that keep new ones on-brand: [scripts/mascots-3d/README.md](scripts/mascots-3d/README.md).
- **Starter team.** A new RicoBot comes with the Rico Crew team already in place: Scout, Designer, Builder,
  Guard and Research, their channels, skills (token saver, caveman voice, repo scouting, design direction,
  secure review, research log) and paused routines. It is added once; delete it and it stays deleted.
- **Android app.** A real app with the gold face icon, built on GitHub for every change: see
  [android/README.md](android/README.md).
- **iPad and touch.** On a touch screen 768px wide or more (any iPad):
  - small text steps up one size,
  - small round buttons get a 40px tap area around the same visible button,
  - no grey tap flash or double-tap zoom on controls,
  - the message box stays clear of the Home Screen bar.

  Mouse-and-keyboard computers look exactly as before.
- **Icon.** The face from Rico's logo (without the lettering)
  in gold on an ink-black tile, everywhere: the web app, the iPad Home Screen, and the Mac, Windows and Linux apps.
  The Mac installer window has RicoBot artwork.
- **Accessibility.** An automated WCAG 2.2 AA check (axe) of the first launch, the chat, the bot panel and
  Settings, at iPad size in both looks, finds no contrast or touch-target problems. Sidebar rows are a
  single control each for screen readers and keyboards (rename from the row's menu or a double-click), and
  every chat has a page heading.
- **Updates.** Desktop builds look for updates in RicoBot's own releases instead of MausBot's, so an update
  never turns RicoBot back into MausBot.
- **Runs from an iPad alone.** A GitHub codespace can be RicoBot's computer (see below). MausBot's own
  release and CI workflows are kept in `.github/upstream-workflows/`, where GitHub doesn't run them, so they
  don't use up a private repo's free Actions minutes. `.github/workflows/ricobot-build.yml` builds and checks
  the codespace image instead.

### Still MausBot's

These are services run by MausBot's company, so they keep its name: **MausBot Cloud** and MausBot
accounts, licences and seats; the **@devs** bug reports, which go to the MausBot team; the **MausBot phone
app** in the App Store and Google Play; and in-app MausBot launch offers and announcements.

MausBot's mascot is gone from RicoBot's own screens.

 One leftover shows MausBot itself: the
"What's new" pop-ups that advertise MausBot Cloud features use screenshots of MausBot's app.

## Run it from your iPad (no computer needed)

RicoBot's bots run AI tools that an iPad can't run, so they need a computer somewhere. A **GitHub codespace**
is a cloud computer that GitHub runs for you, set up by `.devcontainer/devcontainer.json`.

1. On this repo's GitHub page, tap **Code → Codespaces → Create codespace on main**.
2. Wait about 10–15 minutes the first time while it builds. Later starts take under a minute.
3. A terminal shows **"Open this link on your iPad"**. Tap the link to pair your iPad.
4. In Safari tap **Share → Add to Home Screen**.
5. In RicoBot's **Settings**, sign in to Claude (or ChatGPT for Codex) with your own plan.

Next time, start the codespace from **github.com/codespaces** first, then open RicoBot. GitHub stops an idle
codespace after 30 minutes (up to 4 hours in Settings → Codespaces), and RicoBot's bots stop with it. Your bots
and chats are kept. Personal accounts get free monthly Codespaces time, about 60 hours on this 2-core machine.
Details and fixes: [deploy/codespace/README.md](deploy/codespace/README.md).

For bots that work around the clock, run RicoBot on your own computer or a server instead.

## Run it on a computer

Requirements: **Node 24+**, **pnpm 10**, and at least one agent CLI —
[`claude`](https://claude.com/claude-code), [`codex`](https://github.com/openai/codex) or
[`grok`](https://x.ai/cli) — installed and signed in. RicoBot runs on a Mac, Windows PC or Ubuntu machine;
an iPad connects to it.

```sh
pnpm install
pnpm build             # builds the web app into dist/ (the RicoBot zip already includes one)
pnpm omb serve --lan   # serves RicoBot on your home network and prints a pairing link
```

For development, use `pnpm dev:server` and `pnpm dev` (app at http://127.0.0.1:5199), plus
`pnpm dev:desktop` for the desktop window.

### On your iPad

1. Run `pnpm omb serve --lan` on your computer. The iPad must be on the same Wi-Fi.
2. Open the pairing link it prints in **Safari** on the iPad and pair.
3. Tap **Share → Add to Home Screen**. RicoBot opens full-screen from its own icon.

To use the iPad away from home, give the computer an HTTPS address with `--tailscale`, `--domain` or
`--public-url`. See [docs/self-hosting.md](docs/self-hosting.md) and [docs/phone-web-app.md](docs/phone-web-app.md).

### Desktop app

```sh
pnpm package:mac      # macOS: RicoBot.dmg (needs Xcode tools; unsigned unless you add your own Apple certificate)
pnpm package:win      # Windows installer
pnpm package:linux    # Linux .deb / .rpm / AppImage
```

## License

RicoBot is a modified version of OpenMausBot © 2026 Milind Soni and OpenMausBot contributors, used under
the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for third-party notices and [LICENSING.md](LICENSING.md)
for the `enterprise/` folder, which has its own licence. RicoBot is not affiliated with MausBot, Supamaus
Software, xAI, Meta, OpenAI or Manus.

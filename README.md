# QuietHome: a calm launcher for Samsung TVs

A minimal home screen for Samsung Tizen TVs: big clock, your apps, your HDMI inputs, optional
weather and NBA scores. No ads, no Samsung TV Plus, no tracking, and nothing else running in the
background.

This is a finished, read-only copy, so issues and pull requests are closed. Fork it to make it your own.

Built for a Samsung TV (Tizen 4.0) where Samsung's own home screen was slow, cluttered
and kept opening TV Plus. It should work on most Samsung TVs from 2017 on, but it has only been
tested on one model.

![QuietHome home screen: clock, weather, app tiles and HDMI inputs](docs/screenshot.png)

## What it does

- **Your apps, big and simple.** Pinned apps and HDMI inputs on one screen, everything else under *All apps*.
  Rearrange with the remote (*Edit* tile). Uses only arrows, OK and Back.
- **HDMI tiles** switch the input directly and dim when nothing is plugged in.
- **Weather** (Open-Meteo) and **NBA scores** (ESPN's public scoreboard): both optional and keyless.
- **Hides** Samsung TV Plus and duplicate or test apps.
- **Locked-down network.** The launcher can only reach the two widget hosts above. That limit is enforced twice:
  by the app manifest (`src/config.xml`) and by a Content-Security-Policy (`src/index.html`). No analytics, no
  images from the internet, no cookies sent. Streaming apps you open keep their own network access as usual.

## What you need

- A Samsung smart TV (Tizen) and a computer on the **same home network**
- [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html)
  (free) with the **TV Extensions** installed in its Package Manager
- About 20 minutes

You do **not** need a Samsung account or a paid developer membership.

## Setup

### 1. Put the TV in Developer Mode

1. On the TV, open **Apps**.
2. On the remote, press **1 2 3 4 5**. A Developer Mode dialog appears.
3. Turn Developer Mode **On** and enter your **computer's** IP address
   (Mac: System Settings → Wi-Fi → Details).
4. Restart the TV (hold the power button until it reboots).

Then find the **TV's** IP address: Settings → General → Network → Network Status → IP Settings.

### 2. Create a signing certificate (one time)

Tizen apps must be signed. A personal "Tizen" author certificate is enough, and it stays on your
computer. Pick your own password and keep it to yourself.

In Tizen Studio: **Tools → Certificate Manager → +** → choose **Tizen** (not Samsung) → create a new
author certificate. Name the profile `QuietHome` (or anything you like, then put that name in `.env`).

### 3. Configure

```bash
git clone https://github.com/gravpreet/quiethome.git
cd quiethome
cp .env.example .env                       # set TV_IP (and TIZEN_PROFILE if you used another name)
cp src/js/config.example.js src/js/config.js   # weather location, NBA teams, HDMI names
```

`.env` and `src/js/config.js` hold your personal settings and are **git-ignored**, so they never end
up on GitHub. For weather, two decimal places of latitude and longitude are plenty; you don't need your exact address.

### 4. Build and install

```bash
./build.sh
```

This packages the app, signs it with your certificate, installs it on the TV and opens it. Run
`./build.sh package` to only build `dist/*.wgt` without installing.

### 5. Make it the first thing you see

Tizen web apps can't officially replace the Home button. To get close:
- Open **Apps**, find **Start**, and move it to the front of the app bar.
- In TV settings, turn on **Autorun Smart Hub** / **Autorun Last App** (names vary by year) so
  the TV opens Start after it turns on.

When you're done installing, turn Developer Mode off again (**Apps → 1 2 3 4 5 → Off**, then restart
the TV). The app stays installed and keeps working; you only need Developer Mode back on to install
an update.

## Remote controls

| Button | Home | All apps | Edit mode |
| --- | --- | --- | --- |
| Arrows | move | move | move tile you're carrying |
| OK | open app / input | open app | pick up / drop (Home), pin / unpin (All apps) |
| Back | nothing (this *is* home) | back to Home | finish editing |

## Preview on a computer

Open `src/index.html` in a browser (after creating `config.js`). Without a TV it shows sample apps
so you can work on the layout. To debug on the TV itself, the scripts in `tools/` evaluate JS and
take screenshots over Chrome DevTools Protocol (`node tools/cdp.mjs <port> '<expr>'`).

## Project layout

```text
src/            everything that ships to the TV
  config.xml    app manifest: id, privileges, allowed network hosts
  index.html    page and Content-Security-Policy
  js/app.js     grid, focus, editing, remote keys
  js/platform.js Tizen API wrapper (app list, launch, HDMI) + desktop mock
  js/widgets.js weather + NBA (the only network code)
  js/config.example.js  template for your config.js
tools/          dev helpers (CDP eval / screenshot)
docs/           extra notes, including optional privacy hardening
build.sh        package + sign + install
```

## Uninstall

```bash
~/tizen-studio/tools/ide/bin/tizen uninstall -s <TV_IP>:26101 -p QuietHome0.Launcher
```

Or remove **Start** from the TV's app list like any other app.

## Going further

[docs/privacy-hardening.md](docs/privacy-hardening.md) covers optional steps beyond the launcher,
such as declining Samsung's ad and viewing-data agreements and using a filtering DNS.

## Credits

- Inspired by [arn0-tv](https://github.com/NelsonEU/arn0-tv); this project is a separate implementation.
- [Outfit](https://fonts.google.com/specimen/Outfit) font, SIL Open Font License (`src/fonts/OFL.txt`).
- Weather by [Open-Meteo](https://open-meteo.com/). Scores from ESPN's public scoreboard feed. Not affiliated with Samsung, ESPN or any streaming service.

## Repo security

Every pull request is scanned for secrets and linted. What runs: [docs/repo-security.md](docs/repo-security.md).

## License

MIT, see [LICENSE](LICENSE).

# Pane Relief

An arcade brick breaker about smashing stained-glass windows with a glowing marble. It has 24 picture windows, 100 classic walls, a new window every day, and an endless mode with charms and moth guardians. It runs in a browser, installs like an app and works offline.

## Put it online

1. In this repository on GitHub, open **Settings**, then **Pages**. In the phone app, open the repository in a browser first.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Pick the **main** branch and the **/ (root)** folder, then press **Save**.
4. After a minute or two the page shows the game's web address.

Free GitHub accounts need the repository to be public for Pages.

## Install it

- **Android (Chrome):** open the address and press **Install app** on the title screen, or use the browser menu and choose **Add to Home screen**.
- **iPhone or iPad (Safari):** press **Share**, then **Add to Home Screen**.
- **Computer (Chrome or Edge):** press the install icon in the address bar.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, menus and styles |
| `game.js` | Rules, controls, goals, workshop and moving pieces |
| `render.js` | Lighting: glass, lead, stone and sunbeams (WebGL 2) |
| `levels.js` | The windows and walls, drawn as text |
| `scenes.js` | The four painted views |
| `audio.js` | Sounds and music, made in code |
| `app.js`, `sw.js`, `manifest.webmanifest` | Installing and offline play |

There is no build step. To run it on a computer, start `python3 -m http.server` in this folder and open `http://localhost:8000`.

After changing any file, raise `VERSION` in `sw.js`, or installed copies will keep the old one.

Progress is saved on each device. The fonts, Alegreya Sans and Grenze Gotisch, are under the SIL Open Font License (`fonts/LICENSE.txt`).

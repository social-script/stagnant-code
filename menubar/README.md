# StagnantBar — macOS menu-bar app

Your live Claude Code Stagnation Score in the menu bar, color-coded, with a
dropdown breakdown. No dock icon.

```bash
cd menubar
./build.sh
open StagnantBar.app
```

Look for `▌ <score>` on the right of your menu bar (red ≥66, orange ≥33, green
below). The dropdown shows idle windows and days wasted, plus **Refresh now**
and **Quit**.

It shells out to the `stagnant` CLI every 5 minutes (which keeps its own 10-min
cache), so it's light. `build.sh` bakes in the absolute paths to `node` and
`src/index.js`, so it works before the npm package is published.

**To launch at login:** System Settings → General → Login Items → add
`StagnantBar.app`.

Built with `swiftc` (no Xcode project). The `.app` is a build artifact and is
git-ignored; rebuild it anywhere with `./build.sh`.

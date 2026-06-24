// StagnantBar — your Claude Code Stagnation Score, live in the macOS menu bar.
// A tiny native app: it periodically refreshes the score (via the stagnant CLI,
// which keeps its own 10-min cache) and reads the cached numbers to update the
// menu-bar title and dropdown. No dock icon (LSUIElement).
//
// __NODE__ and __ENTRY__ are filled in at build time by build.sh.

import Cocoa

let NODE = "__NODE__"
let ENTRY = "__ENTRY__"
let CACHE = NSHomeDirectory() + "/.stagnant-cache.json"
let REFRESH_SECONDS: TimeInterval = 300

struct Snap {
    var score: Int        // this month's stagnation %
    var idle: Int         // idle 5h windows this month
    var possible: Int
    var stagnantTokens: String
    var period: String
}

func severityColor(_ score: Int) -> NSColor {
    if score >= 66 { return NSColor.systemRed }
    if score >= 33 { return NSColor.systemOrange }
    return NSColor.systemGreen
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    var statusItem: NSStatusItem!
    var timer: Timer?

    func applicationDidFinishLaunching(_ notification: Notification) {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem.button?.title = "▌ …"
        render(readCache())
        refresh()
        timer = Timer.scheduledTimer(withTimeInterval: REFRESH_SECONDS, repeats: true) { [weak self] _ in
            self?.refresh()
        }
    }

    // Run the CLI to refresh the cache, then re-read + render on the main thread.
    func refresh() {
        DispatchQueue.global(qos: .utility).async { [weak self] in
            let p = Process()
            p.executableURL = URL(fileURLWithPath: NODE)
            p.arguments = [ENTRY, "--statusline", "--no-color"]
            p.standardOutput = Pipe()
            p.standardError = Pipe()
            try? p.run()
            p.waitUntilExit()
            let snap = self?.readCache()
            DispatchQueue.main.async { self?.render(snap) }
        }
    }

    func readCache() -> Snap? {
        guard let data = FileManager.default.contents(atPath: CACHE),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let empty = obj["empty"] as? Bool, empty == false,
              let score = obj["score"] as? Int else { return nil }
        return Snap(
            score: score,
            idle: obj["idle"] as? Int ?? 0,
            possible: obj["possible"] as? Int ?? 0,
            stagnantTokens: obj["stagnantTokens"] as? String ?? "",
            period: obj["period"] as? String ?? ""
        )
    }

    func render(_ snap: Snap?) {
        guard let button = statusItem.button else { return }
        let menu = NSMenu()

        if let s = snap {
            let title = NSAttributedString(
                string: "▌ \(s.score)",
                attributes: [.foregroundColor: severityColor(s.score)]
            )
            button.attributedTitle = title

            addHeader(menu, "Stagnation Score: \(s.score)/100  (\(s.period))")
            addInfo(menu, "\(s.stagnantTokens) tokens idle this month")
            addInfo(menu, "\(s.idle) of \(s.possible) refresh windows idle")
        } else {
            button.title = "▌ —"
            addHeader(menu, "Stagnant Code")
            addInfo(menu, "No Claude Code usage found yet")
        }

        menu.addItem(NSMenuItem.separator())
        let refreshItem = NSMenuItem(title: "Refresh now", action: #selector(refreshNow), keyEquivalent: "r")
        refreshItem.target = self
        menu.addItem(refreshItem)
        let quitItem = NSMenuItem(title: "Quit StagnantBar", action: #selector(quit), keyEquivalent: "q")
        quitItem.target = self
        menu.addItem(quitItem)
        statusItem.menu = menu
    }

    func addHeader(_ menu: NSMenu, _ text: String) {
        let item = NSMenuItem(title: text, action: nil, keyEquivalent: "")
        item.attributedTitle = NSAttributedString(
            string: text,
            attributes: [.font: NSFont.boldSystemFont(ofSize: 13)]
        )
        item.isEnabled = false
        menu.addItem(item)
    }

    func addInfo(_ menu: NSMenu, _ text: String) {
        let item = NSMenuItem(title: text, action: nil, keyEquivalent: "")
        item.isEnabled = false
        menu.addItem(item)
    }

    @objc func refreshNow() { refresh() }
    @objc func quit() { NSApplication.shared.terminate(nil) }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory) // menu-bar only, no dock icon
let delegate = AppDelegate()
app.delegate = delegate
app.run()

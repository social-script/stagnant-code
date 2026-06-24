import { readFileSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

// Wire the live Stagnation Score into the Claude Code status line, in place,
// without trampling whatever else lives in settings.json. We back up first and
// report the previous value so nothing is lost silently.

const SETTINGS = join(homedir(), ".claude", "settings.json");

function selfCommand() {
  // Absolute path to this install's entry point — fast, no npx round-trip per render.
  const here = dirname(fileURLToPath(import.meta.url));
  const entry = join(here, "index.js");
  return `node ${entry} --statusline`;
}

export function installStatusline() {
  const command = selfCommand();
  let settings = {};
  let existed = false;

  if (existsSync(SETTINGS)) {
    existed = true;
    try {
      settings = JSON.parse(readFileSync(SETTINGS, "utf8")) || {};
    } catch {
      return (
        "✗ Could not parse ~/.claude/settings.json — it isn't valid JSON.\n" +
        "  Add this manually instead:\n\n" +
        '  "statusLine": { "type": "command", "command": "' + command + '", "padding": 0 }\n'
      );
    }
  }

  const prev = settings.statusLine;
  if (prev && prev.command === command) {
    return "✓ Already installed — your Claude Code status line shows the Stagnation Score.";
  }

  if (existed) copyFileSync(SETTINGS, SETTINGS + ".bak");
  settings.statusLine = { type: "command", command, padding: 0 };
  writeFileSync(SETTINGS, JSON.stringify(settings, null, 2) + "\n");

  const lines = [];
  lines.push("✓ Installed. Your Claude Code status line now shows your live Stagnation Score.");
  lines.push("  " + SETTINGS + (existed ? "  (backed up to settings.json.bak)" : "  (created)"));
  if (prev) {
    lines.push("");
    lines.push("  Note: replaced an existing statusLine command:");
    lines.push("    " + (prev.command || JSON.stringify(prev)));
    lines.push("  Restore it from the .bak file if you'd rather keep it.");
  }
  lines.push("");
  lines.push("  Open a new Claude Code session (or wait a moment) to see it.");
  return lines.join("\n");
}

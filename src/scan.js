import { readdirSync, statSync, createReadStream } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { createInterface } from "node:readline";

export function projectsDir() {
  return join(homedir(), ".claude", "projects");
}

function walk(dir) {
  const out = [];
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.isFile() && e.name.endsWith(".jsonl")) out.push(p);
  }
  return out;
}

// Yields one usage event per assistant message that reports token usage.
// Each event: { ts: Date, model, output, input, cacheCreate, cacheRead }
async function* readEvents(file) {
  const rl = createInterface({
    input: createReadStream(file, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });
  for await (const line of rl) {
    if (!line.includes('"usage"')) continue;
    let d;
    try {
      d = JSON.parse(line);
    } catch {
      continue;
    }
    const m = d.message;
    const u = m && m.usage;
    if (!u || !d.timestamp) continue;
    const ts = new Date(d.timestamp);
    if (Number.isNaN(+ts)) continue;
    yield {
      ts,
      model: m.model || "?",
      output: u.output_tokens || 0,
      input: u.input_tokens || 0,
      cacheCreate: u.cache_creation_input_tokens || 0,
      cacheRead: u.cache_read_input_tokens || 0,
    };
  }
}

export async function scanAll(dir = projectsDir()) {
  const files = walk(dir);
  const events = [];
  for (const f of files) {
    try {
      for await (const ev of readEvents(f)) events.push(ev);
    } catch {
      /* skip unreadable file */
    }
  }
  events.sort((a, b) => a.ts - b.ts);
  return { files: files.length, events };
}

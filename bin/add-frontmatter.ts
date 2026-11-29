import fetch from "node-fetch";
import { copyFileSync, readFileSync } from "node:fs";
import { Note } from "../model/hackmd.model.js";

// Adds a `title` frontmatter block to every cached note so HackMD stops
// overwriting the note title with the first H1.
//
//   tsx bin/add-frontmatter.ts                dry run (default, no network)
//   tsx bin/add-frontmatter.ts --apply        write to HackMD
//   tsx bin/add-frontmatter.ts --apply --limit 1   only the first N notes
//   tsx bin/add-frontmatter.ts --verbose      show the new head of each note
const NOTE_DATA_PATH = "./res/hackmd-note-data.json";
const FRONTMATTER_REGEX = /^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const apply = process.argv.includes("--apply");
const verbose = process.argv.includes("--verbose");
const limitIndex = process.argv.indexOf("--limit");
const limit = limitIndex >= 0 ? Number(process.argv[limitIndex + 1]) : Infinity;

const token: { hackmd: string } = JSON.parse(
  readFileSync("./token.json", { encoding: "utf8" }),
);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callHackMdApi<T>(
  url: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T | undefined> {
  const res = await fetch(`https://api.hackmd.io/v1${url}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: "Bearer " + token.hackmd,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  if (res.status === 429) {
    console.log("rate limited, retry in 1 min.");
    await sleep(60 * 1000);
    return callHackMdApi(url, init);
  }
  if (!res.ok) {
    throw new Error(`HackMD API ${init.method ?? "GET"} ${url} failed: ${res.status}`);
  }
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : undefined;
}

// `Charachorder` is a known typo of `CharaChorder` in a few titles.
function cleanTitle(title: string): string {
  return title.trim().replaceAll("Charachorder", "CharaChorder");
}

function withFrontmatter(title: string, content: string): string {
  // JSON.stringify yields a valid YAML double-quoted string, so titles with
  // colons, quotes or leading symbols stay safe.
  return `---\ntitle: ${JSON.stringify(title)}\n---\n${content}`;
}

const cachedNotes: Note[] = JSON.parse(readFileSync(NOTE_DATA_PATH, "utf8"));

if (apply) {
  const backupPath = `./res/hackmd-note-data.backup-${Date.now()}.json`;
  copyFileSync(NOTE_DATA_PATH, backupPath);
  console.log(`backup saved to ${backupPath}`);
}

let added = 0;
let skipped = 0;
let processed = 0;
for (const cached of cachedNotes) {
  if (processed >= limit) {
    break;
  }
  // When applying, work from the live note so a concurrent edit is not lost
  // and a title already fixed on HackMD is respected.
  const note = apply
    ? ((await callHackMdApi<Note>(`/notes/${cached.id}`)) as Note)
    : cached;
  const match = FRONTMATTER_REGEX.exec(note.content);
  if (match) {
    skipped++;
    console.log(`[skip]  ${note.id}  ${note.title}  (already has frontmatter)`);
    continue;
  }
  processed++;
  const title = cleanTitle(note.title);
  const newContent = withFrontmatter(title, note.content);
  console.log(`[${apply ? "apply" : "add"}]  ${note.id}  ${title}`);
  if (verbose) {
    console.log(newContent.split("\n").slice(0, 5).join("\n") + "\n");
  }
  if (apply) {
    await callHackMdApi(`/notes/${note.id}`, {
      method: "PATCH",
      body: { content: newContent },
    });
    await sleep(500);
  }
  added++;
}
console.log(
  `\nTotal ${cachedNotes.length}: ${apply ? "updated" : "would add"} ${added}, skipped ${skipped}.${apply ? "" : " Dry run, nothing was changed."}`,
);

import * as cheerio from "cheerio";
import moment from "moment";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { Note } from "../model/hackmd.model.js";
import { NoteTableEntry } from "../model/note-table-entry.model.js";
import { siteConfig } from "../site.config.js";
import { normalizeHeadings } from "../util/normalize-headings.js";
import { slugify } from "../util/slugify.js";
import { stripFrontmatter } from "../util/strip-frontmatter.js";

function replaceNoteUrl(
  noteContent: string,
  urlToFileName: Record<string, string>,
) {
  let result = noteContent;
  Object.entries(urlToFileName).forEach(([url, fileName]) => {
    result = result.replaceAll(
      new RegExp(String.raw`\[([^\]]+)\]\(${url}(#[^)]+)?\)`, "g"),
      `<a href="{% post_path ${fileName} %}$2">$1</a>`,
    );
  });
  return result;
}

const rawNotes: Note[] = JSON.parse(
  readFileSync("./res/hackmd-note-data.json", { encoding: "utf8" }),
);
const noteTableData: NoteTableEntry[] = JSON.parse(
  readFileSync("./res/note-table-data.json", { encoding: "utf8" }),
);
// Tracks every slug a note's title has ever produced, keyed by the note's
// stable publish URL, so a title change can still redirect old links here.
const slugHistoryPath = "./res/slug-history.json";
const slugHistory: Record<string, string[]> = existsSync(slugHistoryPath)
  ? JSON.parse(readFileSync(slugHistoryPath, { encoding: "utf8" }))
  : {};
// The note table is the source of truth for which notes belong to this edition.
// Matching on it also excludes the notebook and note list, which are tagged like
// the rest but are not posts.
const selfNoteUrls = new Set(noteTableData.map((entry) => entry.selfNoteUrl));
const notes = rawNotes.filter((n) => selfNoteUrls.has(n.publishLink));
const urlToFileName: Record<string, string> = {};
const imageUrls = new Set<string>();
for (const note of rawNotes) {
  const url = note.publishLink.replace("https://hackmd.io", "");
  const fileName = slugify(note.title);
  urlToFileName[url] = fileName;
}
for (const note of notes) {
  const regExp = /!\[.*?\]\((https:\/\/hackmd\.io\/_uploads\/[^)]+)\)/g;
  let match;
  while ((match = regExp.exec(note.content)) !== null) {
    imageUrls.add(match[1]);
  }
}
for (const url of imageUrls) {
  const fileName = url.split("/").pop() as string;
  if (existsSync(`source/images/${fileName}`)) {
    continue;
  }
  const response = await fetch(url);
  const buffer = await response.arrayBuffer();
  writeFileSync(`source/images/${fileName}`, Buffer.from(buffer));
}
let written = 0;
let skipped = 0;
for (const note of notes) {
  const url = note.publishLink.replace("https://hackmd.io", "");
  const response = await fetch(note.publishLink);
  const html = await response.text();
  const $ = cheerio.load(html);
  const description = $('meta[name="description"]').attr("content") || "";
  const noteTableEntry = noteTableData.find((entry) =>
    entry.selfNoteUrl.endsWith(url),
  );
  if (!noteTableEntry) {
    console.warn(`No note table entry found for note: ${note.title}`);
    skipped++;
    continue;
  }
  // Every other edition that has a published note for this one, in the order
  // `siteConfig.otherLanguages` lists them.
  const otherLanguages = siteConfig.otherLanguages.flatMap((language) => {
    const otherNoteUrl = noteTableEntry.otherNoteUrls[language.lang];
    const otherNote = rawNotes.find((n) => n.publishLink === otherNoteUrl);
    if (!otherNote) {
      console.warn(`No ${language.lang} note found for note: ${note.title}`);
      return [];
    }
    return [{ ...language, fileName: slugify(otherNote.title) }];
  });
  if (otherLanguages.length === 0) {
    skipped++;
    continue;
  }
  const fileName = urlToFileName[url];
  const slugsForNote = slugHistory[url] ?? [];
  if (!slugsForNote.includes(fileName)) {
    slugsForNote.push(fileName);
  }
  slugHistory[url] = slugsForNote;
  const legacySlugs = slugsForNote.filter((slug) => slug !== fileName);
  for (const legacySlug of legacySlugs) {
    const legacyPostPath = `source/_posts/${legacySlug}.md`;
    if (existsSync(legacyPostPath)) {
      unlinkSync(legacyPostPath);
    }
  }
  const markdownFileContent = `---
title: ${note.title}
description: ${description}
date: ${moment(note.createdAt).toISOString()}
updated: ${moment(note.lastChangedAt).toISOString()}
categories: [${noteTableEntry.category}, ${noteTableEntry.subCategory}]
alias:
${[
  ...[-2, -1, 0, 1, 2].map(
    (offset) =>
      moment(note.createdAt).add(offset, "days").format("  - /YYYY/MM/DD/") +
      fileName +
      "/",
  ),
  ...legacySlugs.map((slug) => `  - /${slug}/`),
].join("\n")}
otherLanguages:
${otherLanguages
  .map(
    (language) => `  - text: ${language.text}
    lang: ${language.lang}
    path: ${language.baseUrl}${language.fileName}/`,
  )
  .join("\n")}
hackMDUrl: ${note.publishLink}
---
${replaceNoteUrl(
  normalizeHeadings(stripFrontmatter(note.content).replaceAll(/\[TOC\]\s*\n/g, ""))
    .replaceAll(
      /:::spoiler (.*)\n([\S\s]*?):::/g,
      '{% collapsecard "$1" %}$2{% endcollapsecard %}',
    )
    .replaceAll(
      /:::spoiler\n([\S\s]*?):::/g,
      `{% collapsecard "${siteConfig.spoilerFallbackTitle}" %}$1{% endcollapsecard %}`,
    )
    .replaceAll(":::info", "{% blockquote %}")
    .replaceAll(":::warning", "{% blockquote %}")
    .replaceAll(":::", "{% endblockquote %}")
    .replaceAll(/\[^\w+\]/g, " $0")
    .replaceAll(":heavy_check_mark:", '<div class="check"></div>')
    .replaceAll("https://hackmd.io/_uploads/", siteConfig.imageBasePath),
  urlToFileName,
)}
`;
  writeFileSync(`source/_posts/${fileName}.md`, markdownFileContent);
  written++;
}
writeFileSync(slugHistoryPath, `${JSON.stringify(slugHistory, null, 2)}\n`);
console.log(`${written} post(s) written, ${skipped} note(s) skipped.`);

import * as cheerio from "cheerio";
import { readFileSync, writeFileSync } from "node:fs";
import puppeteer from "puppeteer";
import { NoteTableEntry } from "../model/note-table-entry.model.js";
import { siteConfig } from "../site.config.js";

const config: { noteTableUrl: string } = JSON.parse(
  readFileSync("./config.json", { encoding: "utf8" })
);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractNoteUrlFromGoogleUrl(googleUrl: string): string | null {
  const url = new URL(googleUrl);
  const params = url.searchParams;
  return params.get("q");
}

function extractNoteUrlFromHref(href: string | undefined): string | null {
  return href ? extractNoteUrlFromGoogleUrl(href) : null;
}

const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.goto(config.noteTableUrl, { waitUntil: "networkidle2" });
const iframeSelector = "iframe";
await page?.waitForSelector("iframe");
await sleep(5000);
const iframeElementHandle = await page.$(iframeSelector);
const iframeContentFrame = await iframeElementHandle?.contentFrame();
const content = await iframeContentFrame?.evaluate(() => {
  return document.body.innerHTML;
});
const $ = cheerio.load(content || "");
const rows = $("table.waffle > tbody > tr");
const noteTableData: NoteTableEntry[] = [];
rows.each((_, row) => {
  const cells = $(row).find("td");
  const category = cells.eq(0).text().trim();
  if (!siteConfig.noteCategories.includes(category)) {
    return;
  }
  // Column 2 holds this edition's own note; every other edition has its own
  // column, which `siteConfig.otherLanguages[].noteTableColumn` points at.
  const selfNoteUrl = extractNoteUrlFromHref(cells.eq(2).find("a").attr("href"));
  if (!selfNoteUrl) {
    return;
  }
  const otherNoteUrls: Record<string, string> = {};
  for (const { lang, noteTableColumn } of siteConfig.otherLanguages) {
    const otherNoteUrl = extractNoteUrlFromHref(
      cells.eq(noteTableColumn).find("a").attr("href"),
    );
    if (otherNoteUrl) {
      otherNoteUrls[lang] = otherNoteUrl;
    }
  }
  const data: NoteTableEntry = {
    category,
    subCategory: cells.eq(1).text().trim(),
    selfNoteUrl,
    otherNoteUrls,
  };
  noteTableData.push(data);
});
await browser.close();
writeFileSync(
  "./res/note-table-data.json",
  JSON.stringify(noteTableData, null, 2)
);

const FRONTMATTER_REGEX = /^﻿?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/;

/**
 * Remove a leading YAML frontmatter block from a HackMD note. The notes carry a
 * `title` frontmatter to stop HackMD from renaming them after their first H1;
 * the post gets its own frontmatter, so the note's must not leak into the body.
 */
export function stripFrontmatter(content: string): string {
  return content.replace(FRONTMATTER_REGEX, "");
}

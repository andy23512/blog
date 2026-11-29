export interface NoteTableEntry {
  category: string;
  subCategory: string;
  /** The note backing this entry in the edition currently being built. */
  selfNoteUrl: string;
  /**
   * The same note in each of the other language editions, keyed by the edition's
   * `lang` (see `siteConfig.otherLanguages`). An edition is left out when the
   * sheet has no link for it yet.
   */
  otherNoteUrls: Record<string, string>;
}

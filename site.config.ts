/**
 * Everything that legitimately differs between the editions of the blog
 * (`blog`, `blog-zh-tw` and `blog-ja`). Every other file under bin/, model/,
 * util/ and scripts/ is byte-identical across the repositories — keep it that
 * way and add new per-language values here instead.
 */
export const siteConfig = {
  /**
   * The other editions, linked from each post and from the hreflang tags, in
   * the order they are listed. `noteTableColumn` is the 0-based column of this
   * edition's sheet that holds the same note in that edition.
   */
  otherLanguages: [
    {
      lang: "zh-TW",
      text: "繁體中文版",
      baseUrl: "https://andy23512.github.io/blog-zh-tw/",
      noteTableColumn: 4,
    },
    {
      lang: "ja",
      text: "日本語版",
      baseUrl: "https://andy23512.github.io/blog-ja/",
      noteTableColumn: 5,
    },
  ],
  /** HackMD image URLs are rewritten to this path when a note is imported. */
  imageBasePath: "/blog/images/",
  /** Category values used by this edition's sheet of the note table. */
  noteCategories: ["Note", "Article"],
  /** Label for a spoiler block that carries no title of its own. */
  spoilerFallbackTitle: "Show Detail",
  /**
   * Site-wide Open Graph image. The JPG is rendered by `yarn og` and committed;
   * `url` is what the meta tags point at. See bin/generate-og-image.ts.
   */
  ogImage: {
    url: "https://andy23512.github.io/blog/images/og-image.jpg",
    fontFamily: "Inter, 'Helvetica Neue', 'PingFang TC', 'Noto Sans CJK TC', sans-serif",
    kicker: "TANGENT CHANG · 🐰📐",
    title: "Tangent's Blog",
    titleSize: 92,
    subtitle: ["Unofficial CharaChorder", "articles and notes"],
    footer: "andy23512.github.io/blog",
  },
};

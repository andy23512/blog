/* global hexo */
'use strict';

const markedFootnote = require('marked-footnote');

const EMOJI = {
  information_source: 'ℹ️',
  no_entry_sign: '🚫',
  x: '❌',
  arrow_down: '⬇️',
  arrow_left: '⬅️',
  arrow_right: '➡️'
};

// Typography rules modeled on markdown-it's `typographer` option, which the
// site used before: only exactly "--" / "---" become dashes, so a run such as
// "------CCN------" stays as typed.
function typographer(str, quotes) {
  const [openDbl, closeDbl, openSgl, closeSgl] =
    typeof quotes === 'string' && quotes.length === 4 ? quotes : ['“', '”', '‘', '’'];

  return (
    str
      .replace(/\((c|tm|r)\)/gi, (m, k) => ({ c: '©', r: '®', tm: '™' })[k.toLowerCase()])
      .replace(/\+-/g, '±')
      .replace(/\.{2,}/g, '…')
      .replace(/\?{4,}/g, '???')
      .replace(/!{4,}/g, '!!!')
      .replace(/,{2,}/g, ',')
      .replace(/(^|[^-])---(?=[^-]|$)/gm, '$1—')
      .replace(/(^|\s)--(?=\s|$)/gm, '$1–')
      .replace(/(^|[^-\s])--(?=[^-\s]|$)/gm, '$1–')
      // Quote direction depends on the previous inline token (a link, bold
      // text, ...), which is unknown here; leave placeholders for
      // fixQuotes() to resolve once the whole inline sequence is lexed.
      .replace(/"/g, QUOTE_DBL)
      .replace(/'/g, QUOTE_SGL)
  );
}

const QUOTE_DBL = '\u0001';
const QUOTE_SGL = '\u0002';

function resolveQuotes(text, prev, quotes) {
  const [openDbl, closeDbl, openSgl, closeSgl] =
    typeof quotes === 'string' && quotes.length === 4 ? quotes : ['“', '”', '‘', '’'];
  const s = prev + text;
  return s
    .replace(new RegExp(`(^|[-—/([{\u0001\\s])${QUOTE_SGL}`, 'g'), '$1' + openSgl)
    .replace(new RegExp(QUOTE_SGL, 'g'), closeSgl)
    .replace(new RegExp(`(^|[-—/([{${openSgl}\\s])${QUOTE_DBL}`, 'g'), '$1' + openDbl)
    .replace(new RegExp(QUOTE_DBL, 'g'), closeDbl)
    .slice(prev.length);
}

// Walk every inline sequence; a text token's quotes are resolved against the
// last character of whatever came before it in the same sequence.
function fixQuotes(tokens, quotes) {
  let prev = '';
  for (const t of tokens) {
    if (t.type === 'text' && !t.tokens) {
      t.text = resolveQuotes(t.text, prev, quotes);
      prev = t.text.slice(-1) || prev;
      continue;
    }
    for (const key of ['tokens', 'items', 'content']) if (Array.isArray(t[key])) fixQuotes(t[key], quotes);
    if (t.type === 'table') {
      t.header.forEach((c) => fixQuotes(c.tokens, quotes));
      t.rows.forEach((row) => row.forEach((c) => fixQuotes(c.tokens, quotes)));
    }
    prev = (t.raw || '').slice(-1) || prev;
  }
}

const EMOJI_RE = new RegExp(`:(?:${Object.keys(EMOJI).join('|')}):`);

const escapeHtml =(s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const mark = {
  name: 'mark',
  level: 'inline',
  start(src) {
    return src.search(/==\S/);
  },
  tokenizer(src) {
    const m = /^==(?=\S)([\s\S]*?\S)==/.exec(src);
    if (m) {
      return { type: 'mark', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
    }
  },
  renderer(token) {
    return `<mark>${this.parser.parseInline(token.tokens)}</mark>`;
  }
};

const emoji = {
  name: 'emoji',
  level: 'inline',
  // marked cuts plain text at the position returned here, so only report real
  // emoji candidates: returning the first ":" would split "https://..." and
  // stop it from being auto-linked.
  start(src) {
    return src.search(EMOJI_RE);
  },
  tokenizer(src) {
    const m = /^:([a-z0-9_+-]+):/.exec(src);
    if (m && EMOJI[m[1]]) {
      return { type: 'emoji', raw: m[0], text: EMOJI[m[1]] };
    }
  },
  renderer(token) {
    return token.text;
  }
};

hexo.extend.filter.register('marked:use', function (use) {
  use(markedFootnote({ refMarkers: true, footnoteDivider: true }));
  const quotes = (hexo.config.marked || {}).quotes;
  use({
    hooks: {
      processAllTokens(tokens) {
        fixQuotes(tokens, quotes);
        return tokens;
      }
    }
  });
});

hexo.extend.filter.register('marked:extensions', function (extensions) {
  extensions.push(mark, emoji);
});

// Replace hexo-renderer-marked's smartypants (which turns every "--" into a dash).
hexo.extend.filter.register('marked:tokenizer', function (tokenizer) {
  // markdown-it only treats "~~text~~" as strikethrough; marked also accepts a
  // single "~", which turns "2~3 keys ... 3~4" into <del>.
  tokenizer.del = function (src) {
    const m = /^~~(?=\S)([\s\S]*?\S)~~/.exec(src);
    if (m) {
      return { type: 'del', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
    }
  };

  tokenizer.inlineText = function (src) {
    const { quotes, smartypants } = this.options;
    const cap = this.rules.inline.text.exec(src);
    if (!cap) return;
    let text;
    if (this.lexer.state.inRawBlock || this.rules.inline.url.exec(src)) {
      text = cap[0];
    } else {
      text = escapeHtml(smartypants ? typographer(cap[0], quotes) : cap[0]);
    }
    return { type: 'text', raw: cap[0], text };
  };
});

// Keep the heading markup the site produced with markdown-it-anchor:
// `<a class="header-anchor">¶</a>` before the text, and "-v2", "-v3" suffixes
// for duplicate heading ids (hexo-renderer-marked would emit "-1", "-2").
hexo.extend.filter.register('marked:renderer', function (renderer) {
  const original = renderer.heading;
  renderer.heading = function (token) {
    const counts = this.options._headingId || {};
    const before = { ...counts };
    const html = original.call(this, token);
    const m = /^<h(\d) id="([^"]*)"><a href="#[^"]*" class="headerlink" title="[^"]*"><\/a>([\s\S]*)<\/h\d>$/.exec(html);
    if (!m) return html;
    let [, level, id, text] = m;
    const key = Object.keys(counts).find((k) => counts[k] !== before[k] && before[k] !== undefined);
    if (key && id === `${key}-${counts[key] - 1}`) {
      id = `${key}-v${counts[key]}`;
    }
    return `<h${level} id="${id}"><a class="header-anchor" href="#${id}">¶</a>${text}</h${level}>\n`;
  };
});

// markdown-it always emitted an alt attribute (empty when no alt text was given).
hexo.extend.filter.register('marked:renderer', function (renderer) {
  const original = renderer.image;
  renderer.image = function (token) {
    const html = original.call(this, token);
    return /^<img\b[^>]*\salt=/.test(html) ? html : html.replace(/^<img\b/, '<img alt=""');
  };
});

// hexo-renderer-marked re-encodes every href with hexo-util's encodeURL, which
// decodes "%2B"/"%3D" in query strings ("+" then means a space) and appends "/"
// to bare hosts. markdown-it kept the URL as written, so do the same: only
// percent-encode characters that are not valid in a URL, leave "%XX" alone.
hexo.extend.filter.register('marked:renderer', function (renderer) {
  const original = renderer.link;
  renderer.link = function (token) {
    const html = original.call(this, token);
    const href = token.href;
    if (!href || /^mailto:/i.test(href)) return html;
    const kept = href
      .replace(/[^\x21-\x7e]|["<>\\^`{|}]/g, (c) => encodeURIComponent(c))
      .replace(/&(?!amp;)/g, '&amp;');
    return html.replace(/^<a href="[^"]*"/, () => `<a href="${kept}"`);
  };
});

// markdown-it rendered ~~text~~ as <s>, not <del>.
hexo.extend.filter.register('marked:renderer', function (renderer) {
  renderer.del = function (token) {
    return `<s>${this.parser.parseInline(token.tokens)}</s>`;
  };
});

// marked-footnote adds a visually-hidden "Footnotes" <h2> (class sr-only). The
// theme has no .sr-only style, so it would show up in the page and in the TOC.
hexo.extend.filter.register('after_post_render', function (data) {
  data.content = data.content.replace(/<h2\b[^>]*\bid="footnote-label"[^>]*>Footnotes<\/h2>\s*/, "");
  // markdown-it-footnote used U+21A9 U+FE0E (text presentation) for the back-reference arrow.
  data.content = data.content.replace(/(data-footnote-backref[^>]*>)\u21A9(?!\uFE0E)/g, "$1\u21A9\uFE0E");
  return data;
});

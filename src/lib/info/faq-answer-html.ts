import "server-only";
import sanitizeHtml from "sanitize-html";

/**
 * FAQ answers are HTML from the admin's formatting box, the same box as the
 * product description (owner, 2026-12-30): bold, italic, underline, headings,
 * lists, alignment and links. The API cleans them when saved; they are cleaned
 * again here, so the shop never shows anything but that formatting. Shop links
 * stay in the tab, other sites open a new one; any other link keeps its words
 * but stops being a link.
 */
const SAFE_LINK = /^(\/(?!\/)|#|mailto:|tel:|https?:\/\/)/i;

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "h2",
    "h3",
    "h4",
    "ul",
    "ol",
    "li",
    "a",
    "blockquote",
  ],
  allowedAttributes: { a: ["href", "target", "rel"], "*": ["style"] },
  allowedStyles: { "*": { "text-align": [/^(left|right|center|justify)$/] } },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => {
      const href = (attribs.href ?? "").trim();
      if (!SAFE_LINK.test(href)) return { tagName: "span", attribs: {} as sanitizeHtml.Attributes };
      return /^https?:\/\//i.test(href)
        ? { tagName, attribs: { href, target: "_blank", rel: "noopener noreferrer" } }
        : { tagName, attribs: { href } };
    },
  },
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Links the old marks allowed. */
const SAFE_MARK_HREF = /^(\/(?!\/)|#|mailto:|tel:|https:\/\/)/;

/**
 * The shop's own questions (and answers saved before the formatting box) use
 * two marks, `**bold**` and `[words](/path)`: the same HTML, one paragraph per line.
 */
function marksToHtml(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const html = escapeHtml(line)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_all, words: string, href: string) =>
          SAFE_MARK_HREF.test(href) ? `<a href="${href}">${words}</a>` : words,
        );
      return `<p>${html}</p>`;
    })
    .join("");
}

/** An answer as safe HTML for the FAQ page and the home page. */
export function faqAnswerHtml(answer: string): string {
  const html = /<[a-z][^>]*>/i.test(answer) ? answer : marksToHtml(answer);
  return sanitizeHtml(html, OPTIONS);
}

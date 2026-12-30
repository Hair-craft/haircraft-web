/**
 * The words of a piece of HTML (an FAQ answer), for search engines' FAQ data:
 * tags removed, blocks separated by a space, the common entities decoded.
 */
export function htmlText(html: string): string {
  return html
    .replace(/<\/(p|li|h[2-4]|blockquote)>|<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

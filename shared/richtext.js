/**
 * Minimal, safe rich-text formatting shared by the public site and admin preview.
 * Input is plain text with a small set of conventions:
 *   blank line      → new paragraph
 *   "- " / "* "     → bullet list item
 *   "1. "           → numbered list item
 *   **bold**  *italic*  [label](https://link)
 * Everything is HTML-escaped first, so stored content can never inject markup.
 */

export const escapeHtml = (value = "") =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Only allow http(s), mailto, tel, same-page anchors and site-relative paths. */
export const safeUrl = (value = "") => {
  const url = String(value ?? "").trim();
  if (!url) return "";
  if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
  if (url.startsWith("#") || (url.startsWith("/") && !url.startsWith("//"))) return url;
  return "";
};

export const isExternal = (url = "") => /^https?:/i.test(url) && (typeof location === "undefined" || !url.startsWith(location.origin));

/** Inline formatting: bold, italic, links. Input must be raw text. */
export const inline = (raw = "") => {
  let html = escapeHtml(raw);
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, href) => {
    const decoded = href.replace(/&amp;/g, "&");
    const url = safeUrl(decoded);
    if (!url) return label;
    const ext = isExternal(url) ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${escapeHtml(url)}"${ext}>${label}</a>`;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return html;
};

/** Headline formatting: *accent* words and line breaks only. */
export const headline = (raw = "") =>
  escapeHtml(raw)
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");

/** Strip formatting markers for plain-text uses such as meta tags. */
export const plain = (raw = "") =>
  String(raw ?? "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*?([^*]+)\*\*?/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

export const richText = (raw = "") => {
  const blocks = String(raw ?? "").replace(/\r\n/g, "\n").trim().split(/\n\s*\n/);
  return blocks
    .filter((b) => b.trim())
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trimEnd());
      if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
        return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*•]\s+/, ""))}</li>`).join("")}</ul>`;
      }
      if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
        return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`;
      }
      return `<p>${lines.map(inline).join("<br>")}</p>`;
    })
    .join("");
};

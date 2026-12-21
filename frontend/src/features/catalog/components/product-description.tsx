const HAS_MARKUP = /<\/?[a-z][^>]*>/i;

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Descriptions saved before the editor existed are plain text: turn blank-line blocks into paragraphs. */
export function toDescriptionHtml(value: string): string {
  if (HAS_MARKUP.test(value)) return value;
  return value
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block.trim()).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** Storefront description. The HTML is sanitized by the backend (allow-list) before it is stored. */
export function ProductDescription({ html }: { html: string }) {
  return <div className="rich-content max-w-4xl" dangerouslySetInnerHTML={{ __html: toDescriptionHtml(html) }} />;
}

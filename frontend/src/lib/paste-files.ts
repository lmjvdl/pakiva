const EDITABLE = "input:not([type=file]):not([type=checkbox]):not([type=radio]), textarea, [contenteditable]:not([contenteditable=false])";

/** Whether a file passes the `accept` list of an input ("image/*", "image/png" or ".png"); an empty list takes everything. */
export function accepts(accept: string, file: File): boolean {
  const rules = accept.split(",").map((rule) => rule.trim().toLowerCase()).filter(Boolean);
  if (rules.length === 0) return true;
  const type = file.type.toLowerCase();
  return rules.some((rule) => (rule.startsWith(".") ? file.name.toLowerCase().endsWith(rule) : rule.endsWith("/*") ? type.startsWith(rule.slice(0, -1)) : type === rule));
}

let counter = 0;

/** Clipboard pictures all arrive as "image.png"; a name of their own tells them apart in lists. */
export function namedImage(blob: Blob): File {
  counter += 1;
  const extension = blob.type.split("/")[1]?.replace("jpeg", "jpg").replace(/\+.*$/, "") ?? "png";
  return new File([blob], `pasted-${Date.now()}-${counter}.${extension}`, { type: blob.type });
}

/** Pictures in a paste event. Text pasted into a text field stays a text paste, even when the source app adds a picture of it. */
export function imagesFromPaste(event: ClipboardEvent): File[] {
  const data = event.clipboardData;
  if (!data) return [];
  const typing = event.target instanceof Element && event.target.closest(EDITABLE) !== null;
  if (typing && data.types.includes("text/plain")) return [];
  return Array.from(data.files).filter((file) => file.type.startsWith("image/")).map(namedImage);
}

/** Pictures read directly from the clipboard (the paste button, e.g. on phones without Ctrl+V); null when the browser refuses. */
export async function imagesFromClipboard(): Promise<File[] | null> {
  try {
    const items = await navigator.clipboard.read();
    const blobs = await Promise.all(items.flatMap((item) => {
      const type = item.types.find((entry) => entry.startsWith("image/"));
      return type ? [item.getType(type)] : [];
    }));
    return blobs.map(namedImage);
  } catch {
    return null;
  }
}

/**
 * Put files into a file input exactly as if the user had picked them, so its own form code (onChange, react-hook-form,
 * FormData) needs no changes. A multiple input keeps what it already holds. Returns whether anything was added.
 */
export function addToInput(input: HTMLInputElement, files: File[]): boolean {
  const allowed = files.filter((file) => accepts(input.accept, file));
  if (allowed.length === 0 || input.disabled) return false;
  const transfer = new DataTransfer();
  const next = input.multiple ? [...Array.from(input.files ?? []), ...allowed] : allowed.slice(0, 1);
  next.forEach((file) => transfer.items.add(file));
  input.files = transfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

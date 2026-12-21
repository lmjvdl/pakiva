type TextField = HTMLInputElement | HTMLTextAreaElement;

const isTextField = (element: Element | RadioNodeList | null): element is TextField =>
  element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

/**
 * Current DOM values of the named text fields that differ from what the form state holds.
 * Browser autofill can fill inputs without firing input events, so the state would still be empty.
 */
export function readStaleValues(form: HTMLFormElement, current: Record<string, string>): Record<string, string> {
  const stale: Record<string, string> = {};
  for (const [name, value] of Object.entries(current)) {
    const field = form.elements.namedItem(name);
    if (isTextField(field) && field.value !== value) stale[name] = field.value;
  }
  return stale;
}

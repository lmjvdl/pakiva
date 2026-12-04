/** Fold Arabic letter variants and case so Persian search matches regardless of keyboard. */
export function normalize(text: string): string {
  return text.replace(/ي/g, "ی").replace(/ك/g, "ک").toLowerCase().trim();
}

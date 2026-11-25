const numberFormat = new Intl.NumberFormat("fa-IR");

/** Format a number with Persian digits and grouping. */
export const formatNumber = (value: number): string => numberFormat.format(value);

/** Format an integer Rial amount for display. */
export const formatRial = (value: number): string => `${formatNumber(value)} ریال`;

const dateFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** Format an ISO timestamp as a Jalali date and time. */
export const formatDateTime = (iso: string): string => dateFormat.format(new Date(iso));

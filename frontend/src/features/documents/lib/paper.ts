export type PaperId = "a3" | "a4" | "a5" | "a6" | "letter" | "legal" | "receipt80" | "receipt58";
export type Orientation = "portrait" | "landscape";

export interface PaperSize {
  id: PaperId;
  label: string;
  widthMm: number;
  /** Fixed sheet height; `null` for a thermal roll whose page grows with the content. */
  heightMm: number | null;
  marginMm: number;
  /** Multiplier of every text size and spacing step, so the design that suits A4 stays proportional. */
  scale: number;
  /** Draw the double frame around the sheet (it costs space, so tiny sheets skip it). */
  frame: boolean;
}

const A4: PaperSize = { id: "a4", label: "A4", widthMm: 210, heightMm: 297, marginMm: 10, scale: 1, frame: true };

export const PAPER_SIZES: readonly PaperSize[] = [
  A4,
  { id: "a5", label: "A5", widthMm: 148, heightMm: 210, marginMm: 8, scale: 0.82, frame: true },
  { id: "a6", label: "A6", widthMm: 105, heightMm: 148, marginMm: 6, scale: 0.75, frame: false },
  { id: "a3", label: "A3", widthMm: 297, heightMm: 420, marginMm: 14, scale: 1.3, frame: true },
  { id: "letter", label: "Letter", widthMm: 215.9, heightMm: 279.4, marginMm: 10, scale: 1, frame: true },
  { id: "legal", label: "Legal", widthMm: 215.9, heightMm: 355.6, marginMm: 10, scale: 1, frame: true },
  { id: "receipt80", label: "رول حرارتی ۸۰ میلی‌متر", widthMm: 80, heightMm: null, marginMm: 3, scale: 0.8, frame: false },
  { id: "receipt58", label: "رول حرارتی ۵۸ میلی‌متر", widthMm: 58, heightMm: null, marginMm: 2.5, scale: 0.7, frame: false },
];

export const DEFAULT_PAPER: PaperId = "a4";

/** Below this printable width the tables become stacked cards and multi-column blocks collapse. */
const STACKED_BELOW_MM = 100;
const SINGLE_COLUMN_BELOW_MM = 80;
const TWO_COLUMNS_BELOW_MM = 160;

export interface PaperGeometry {
  size: PaperSize;
  orientation: Orientation;
  /** Sheet width in millimetres after the orientation is applied. */
  widthMm: number;
  /** Sheet height in millimetres, `null` for a roll. */
  heightMm: number | null;
  /** Printable width inside the margins. */
  contentWidthMm: number;
  /** Tables render as stacked cards instead of columns. */
  stacked: boolean;
  /** Most columns a facts grid may use at this width. */
  maxColumns: 1 | 2 | 4;
}

export function findPaper(id: string | null | undefined): PaperSize {
  return PAPER_SIZES.find((size) => size.id === id) ?? A4;
}

export function paperGeometry(size: PaperSize, requested: Orientation): PaperGeometry {
  const orientation: Orientation = size.heightMm === null ? "portrait" : requested;
  const landscape = orientation === "landscape" && size.heightMm !== null;
  const widthMm = landscape ? (size.heightMm ?? size.widthMm) : size.widthMm;
  const heightMm = landscape ? size.widthMm : size.heightMm;
  const contentWidthMm = widthMm - size.marginMm * 2;
  const maxColumns = contentWidthMm < SINGLE_COLUMN_BELOW_MM ? 1 : contentWidthMm < TWO_COLUMNS_BELOW_MM ? 2 : 4;
  return { size, orientation, widthMm, heightMm, contentWidthMm, stacked: contentWidthMm < STACKED_BELOW_MM, maxColumns };
}

const mm = (value: number): string => `${Math.round(value * 100) / 100}mm`;

/** The `@page` rule that makes the browser (and "Save as PDF") produce exactly this sheet. */
export function pageRule(geometry: PaperGeometry, rollHeightMm: number): string {
  const height = geometry.heightMm ?? Math.max(rollHeightMm, 40);
  return `@page { size: ${mm(geometry.widthMm)} ${mm(height)}; margin: ${mm(geometry.size.marginMm)}; }`;
}

/** Height of a roll page: the content plus both margins, rounded up so the last line is never cut. */
export function rollHeight(contentPx: number, marginMm: number): number {
  return Math.ceil((contentPx * 25.4) / 96 + marginMm * 2 + 1);
}

export function columnsFor(requested: number, geometry: PaperGeometry): number {
  return Math.min(requested, geometry.maxColumns);
}

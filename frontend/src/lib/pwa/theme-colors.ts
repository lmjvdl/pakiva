/**
 * Browser chrome colors for the web manifest and the `theme-color` meta tag.
 * Those surfaces cannot read CSS variables, so they need literal values that mirror the
 * `--surface` token of each theme in `src/styles/theme.css`. Keep both in sync when re-theming.
 */
export const PWA_THEME_COLORS = {
  light: "#f6f4ee",
  dark: "#252830",
} as const;

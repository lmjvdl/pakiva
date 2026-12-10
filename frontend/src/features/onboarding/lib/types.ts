export interface TourStep {
  /** Value of the `data-tour` attribute on the element this step points at. */
  target: string;
  title: string;
  body: string;
}

export interface TourConfig {
  /** Stable identifier; once a user finishes or skips it, the tour is not shown again. */
  id: string;
  /** Bump to show an updated tour again to users who already saw the old one. */
  version?: number;
  steps: TourStep[];
}

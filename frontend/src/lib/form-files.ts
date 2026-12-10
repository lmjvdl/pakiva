import type { BaseSyntheticEvent } from "react";

/** Files chosen in the file input called `field` (default `attachments`) of the submitted form. */
export function attachedFiles(event: BaseSyntheticEvent | undefined, field = "attachments"): File[] {
  if (!(event?.target instanceof HTMLFormElement)) return [];
  return new FormData(event.target).getAll(field).filter((value): value is File => value instanceof File && value.size > 0);
}

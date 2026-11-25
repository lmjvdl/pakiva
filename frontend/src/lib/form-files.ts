import type { BaseSyntheticEvent } from "react";

/** Files chosen in the `attachments` input of the submitted form. */
export function attachedFiles(event: BaseSyntheticEvent | undefined): File[] {
  if (!(event?.target instanceof HTMLFormElement)) return [];
  return new FormData(event.target).getAll("attachments").filter((value): value is File => value instanceof File && value.size > 0);
}

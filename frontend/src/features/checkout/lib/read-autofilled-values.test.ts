import { describe, expect, it } from "vitest";

import { readStaleValues } from "./read-autofilled-values";

function buildForm(): HTMLFormElement {
  const form = document.createElement("form");
  form.innerHTML = '<input name="receiver_name" /><textarea name="address_line"></textarea><input name="postal_code" />';
  return form;
}

describe("readStaleValues", () => {
  it("returns DOM values the form state has not seen (autofill without input events)", () => {
    const form = buildForm();
    (form.elements.namedItem("receiver_name") as HTMLInputElement).value = "علی رضایی";
    (form.elements.namedItem("address_line") as HTMLTextAreaElement).value = "خیابان امام، پلاک ۱";
    const stale = readStaleValues(form, { receiver_name: "", address_line: "", postal_code: "" });
    expect(stale).toEqual({ receiver_name: "علی رضایی", address_line: "خیابان امام، پلاک ۱" });
  });
  it("ignores fields that are in sync or missing from the form", () => {
    const form = buildForm();
    expect(readStaleValues(form, { receiver_name: "", unknown_field: "x" })).toEqual({});
  });
});

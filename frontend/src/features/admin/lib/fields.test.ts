import { describe, expect, it } from "vitest";

import { buildSchema, toFormValues, toPayload, type FieldDef } from "./fields";

const fields: FieldDef[] = [
  { name: "title", label: "عنوان", kind: "text", required: true },
  { name: "price", label: "قیمت", kind: "number", required: true },
  { name: "discount", label: "تخفیف", kind: "number" },
  { name: "active", label: "فعال", kind: "checkbox" },
  { name: "tags", label: "برچسب", kind: "tags" },
  { name: "options", label: "گزینه‌ها", kind: "lines" },
  { name: "secret", label: "کلید", kind: "password", secret: true, required: true },
  { name: "starts", label: "شروع", kind: "datetime" },
];

describe("admin field helpers", () => {
  it("validates required text and numbers", () => {
    const schema = buildSchema(fields, false);
    const base = { title: "x", price: "10", discount: "", active: true, tags: "", options: "", secret: "k", starts: "" };
    expect(schema.safeParse(base).success).toBe(true);
    expect(schema.safeParse({ ...base, title: " " }).success).toBe(false);
    expect(schema.safeParse({ ...base, price: "abc" }).success).toBe(false);
  });
  it("does not require a secret when editing", () => {
    const schema = buildSchema(fields, true);
    expect(schema.safeParse({ title: "x", price: "1", discount: "", active: false, tags: "", options: "", secret: "", starts: "" }).success).toBe(true);
  });
  it("round-trips rows to form values and payloads", () => {
    const row = { title: "t", price: 5, discount: null, active: true, tags: ["a", "b"], options: [{ value: "x" }, { value: "y" }], starts: null };
    const values = toFormValues(fields, row);
    expect(values.tags).toBe("a، b");
    expect(values.options).toBe("x\ny");
    const payload = toPayload(fields, { ...values, secret: "" }, true) as Record<string, unknown>;
    expect(payload.price).toBe(5);
    expect(payload.discount).toBeNull();
    expect(payload.tags).toEqual(["a", "b"]);
    expect(payload.options).toEqual([{ value: "x" }, { value: "y" }]);
    expect("secret" in payload).toBe(false);
  });

  it("sends JSON-backed list fields as one JSON string in multipart requests", () => {
    const defs: FieldDef[] = [
      { name: "tags", label: "t", kind: "tags" },
      { name: "source_file", label: "f", kind: "file" },
    ];
    const file = new File(["x"], "a.jsx");
    const list: FileList = Object.defineProperties(Object.create(FileList.prototype), { 0: { value: file }, length: { value: 1 } });
    const form = toPayload(defs, { tags: "خردکن، مقایسه", source_file: list }, false) as FormData;
    expect(form.get("tags")).toBe(JSON.stringify(["خردکن", "مقایسه"]));
  });
});

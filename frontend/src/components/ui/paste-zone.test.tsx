import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { PasteZone } from "./paste-zone";

/** jsdom has neither DataTransfer nor settable input files. */
class FakeTransfer {
  files: File[] = [];
  items = { add: (file: File) => this.files.push(file) };
}

const png = () => new File(["x"], "image.png", { type: "image/png" });
const clipboard = (files: File[], types: string[] = ["Files"]) => ({ clipboardData: { files, types } });

function Input({ label, onPick, accept = "image/*", multiple = false }: { label: string; onPick: (files: File[]) => void; accept?: string; multiple?: boolean }) {
  const setup = (node: HTMLInputElement | null) => {
    if (node && !Object.hasOwn(node, "files")) Object.defineProperty(node, "files", { value: [], writable: true, configurable: true });
  };
  return <PasteZone><input ref={setup} aria-label={label} type="file" accept={accept} multiple={multiple} onChange={(event) => onPick(Array.from(event.target.files ?? []))} /></PasteZone>;
}

beforeEach(() => vi.stubGlobal("DataTransfer", FakeTransfer));

it("hands a pasted picture to the input as if it was picked, keeping earlier ones of a multiple input", () => {
  const onPick = vi.fn<(files: File[]) => void>();
  render(<Input label="a" onPick={onPick} multiple />);
  fireEvent.paste(document.body, clipboard([png()]));
  fireEvent.paste(document.body, clipboard([png()]));
  const names = onPick.mock.lastCall?.[0].map((file) => file.name) ?? [];
  expect(names).toHaveLength(2);
  expect(new Set(names).size).toBe(2);
});

it("prefers the zone with the focus and falls back to the first one", () => {
  const first = vi.fn(), second = vi.fn();
  render(<><Input label="a" onPick={first} /><Input label="b" onPick={second} /></>);
  fireEvent.paste(document.body, clipboard([png()]));
  expect(first).toHaveBeenCalledTimes(1);
  screen.getByLabelText("b").focus();
  fireEvent.paste(document.body, clipboard([png()]));
  expect(second).toHaveBeenCalledTimes(1);
  expect(first).toHaveBeenCalledTimes(1);
});

it("leaves text pastes and refused file types alone", () => {
  const onPick = vi.fn();
  render(<><textarea aria-label="t" /><Input label="a" onPick={onPick} accept="application/pdf" /></>);
  fireEvent.paste(screen.getByLabelText("t"), clipboard([png()], ["text/plain", "Files"]));
  fireEvent.paste(document.body, clipboard([png()]));
  expect(onPick).not.toHaveBeenCalled();
});

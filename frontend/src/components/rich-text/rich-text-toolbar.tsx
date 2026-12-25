"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";

import { cn } from "@/lib/cn";

interface ToolButton {
  label: string;
  title: string;
  active: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

/** Start a command with the cursor back in the text, without the page jumping to it. */
const edit = (editor: Editor) => editor.chain().focus(null, { scrollIntoView: false });

const BUTTONS: ToolButton[] = [
  { label: "عنوان", title: "عنوان بخش", active: (e) => e.isActive("heading", { level: 2 }), run: (e) => edit(e).toggleHeading({ level: 2 }).run() },
  { label: "زیرعنوان", title: "زیرعنوان", active: (e) => e.isActive("heading", { level: 3 }), run: (e) => edit(e).toggleHeading({ level: 3 }).run() },
  { label: "پررنگ", title: "متن پررنگ", active: (e) => e.isActive("bold"), run: (e) => edit(e).toggleBold().run() },
  { label: "مورب", title: "متن مورب", active: (e) => e.isActive("italic"), run: (e) => edit(e).toggleItalic().run() },
  { label: "فهرست", title: "فهرست نقطه‌ای", active: (e) => e.isActive("bulletList"), run: (e) => edit(e).toggleBulletList().run() },
  { label: "شماره‌دار", title: "فهرست شماره‌دار", active: (e) => e.isActive("orderedList"), run: (e) => edit(e).toggleOrderedList().run() },
  { label: "نکته", title: "کادر نکته", active: (e) => e.isActive("blockquote"), run: (e) => edit(e).toggleBlockquote().run() },
  { label: "جدول", title: "درج جدول", active: (e) => e.isActive("table"), run: (e) => edit(e).insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run() },
  { label: "لینک", title: "افزودن یا حذف لینک", active: (e) => e.isActive("link"), run: toggleLink },
  { label: "بازگردانی", title: "بازگردانی", active: () => false, run: (e) => edit(e).undo().run() },
];

/** Only useful with the cursor inside a table, so they appear there. */
const TABLE_BUTTONS: ToolButton[] = [
  { label: "+ ردیف", title: "افزودن ردیف زیر این ردیف", active: () => false, run: (e) => edit(e).addRowAfter().run() },
  { label: "حذف ردیف", title: "حذف همین ردیف", active: () => false, run: (e) => edit(e).deleteRow().run() },
  { label: "+ ستون", title: "افزودن ستون بعد از این ستون", active: () => false, run: (e) => edit(e).addColumnAfter().run() },
  { label: "حذف ستون", title: "حذف همین ستون", active: () => false, run: (e) => edit(e).deleteColumn().run() },
  { label: "حذف جدول", title: "حذف کل جدول", active: () => false, run: (e) => edit(e).deleteTable().run() },
];

function toggleLink(editor: Editor): void {
  if (editor.isActive("link")) {
    edit(editor).unsetLink().run();
    return;
  }
  const href = window.prompt("نشانی لینک (https://...)");
  if (href) edit(editor).setLink({ href }).run();
}

/** Formatting buttons for the product description editor. */
export function RichTextToolbar({ editor }: { editor: Editor }) {
  useEditorState({ editor, selector: (state) => state.transactionNumber });
  return (
    <div role="toolbar" aria-label="قالب‌بندی متن" className="flex flex-wrap gap-1 border-b border-border bg-surface-sunken p-1.5">
      {(editor.isActive("table") ? [...BUTTONS.filter((button) => button.label !== "جدول"), ...TABLE_BUTTONS] : BUTTONS).map((button) => (
        <button
          key={button.label}
          type="button"
          title={button.title}
          aria-pressed={button.active(editor)}
          onMouseDown={(event) => event.preventDefault()} // the text keeps its focus and selection
          onClick={() => button.run(editor)}
          className={cn(
            "min-h-9 rounded-lg px-2.5 text-xs transition-smooth",
            button.active(editor) ? "bg-primary text-primary-fg" : "bg-surface text-fg hover:bg-primary-soft",
          )}
        >
          {button.label}
        </button>
      ))}
    </div>
  );
}

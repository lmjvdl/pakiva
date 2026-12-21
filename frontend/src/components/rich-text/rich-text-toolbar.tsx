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

const BUTTONS: ToolButton[] = [
  { label: "عنوان", title: "عنوان بخش", active: (e) => e.isActive("heading", { level: 2 }), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: "زیرعنوان", title: "زیرعنوان", active: (e) => e.isActive("heading", { level: 3 }), run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { label: "پررنگ", title: "متن پررنگ", active: (e) => e.isActive("bold"), run: (e) => e.chain().focus().toggleBold().run() },
  { label: "مورب", title: "متن مورب", active: (e) => e.isActive("italic"), run: (e) => e.chain().focus().toggleItalic().run() },
  { label: "فهرست", title: "فهرست نقطه‌ای", active: (e) => e.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
  { label: "شماره‌دار", title: "فهرست شماره‌دار", active: (e) => e.isActive("orderedList"), run: (e) => e.chain().focus().toggleOrderedList().run() },
  { label: "نکته", title: "کادر نکته", active: (e) => e.isActive("blockquote"), run: (e) => e.chain().focus().toggleBlockquote().run() },
  { label: "جدول", title: "درج جدول", active: (e) => e.isActive("table"), run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run() },
  { label: "لینک", title: "افزودن یا حذف لینک", active: (e) => e.isActive("link"), run: toggleLink },
  { label: "بازگردانی", title: "بازگردانی", active: () => false, run: (e) => e.chain().focus().undo().run() },
];

function toggleLink(editor: Editor): void {
  if (editor.isActive("link")) {
    editor.chain().focus().unsetLink().run();
    return;
  }
  const href = window.prompt("نشانی لینک (https://...)");
  if (href) editor.chain().focus().setLink({ href }).run();
}

/** Formatting buttons for the product description editor. */
export function RichTextToolbar({ editor }: { editor: Editor }) {
  useEditorState({ editor, selector: (state) => state.transactionNumber });
  return (
    <div role="toolbar" aria-label="قالب‌بندی متن" className="flex flex-wrap gap-1 border-b border-border bg-surface-sunken p-1.5">
      {BUTTONS.map((button) => (
        <button
          key={button.label}
          type="button"
          title={button.title}
          aria-pressed={button.active(editor)}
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

"use client";

import { Placeholder } from "@tiptap/extension-placeholder";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { EditorContent, useEditor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { useEffect, useMemo } from "react";

import { attachDragAutoScroll } from "@/components/rich-text/drag-auto-scroll";
import { RichTextToolbar } from "@/components/rich-text/rich-text-toolbar";
import { cn } from "@/lib/cn";

interface RichTextEditorProps {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  invalid?: boolean;
  placeholder?: string;
}

const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    strike: false,
    horizontalRule: false,
    underline: false,
    link: { openOnClick: false },
  }),
  Table,
  TableRow,
  TableHeader,
  TableCell,
];

/** WYSIWYG editor that stores the limited HTML subset the backend sanitizer allows. */
export function RichTextEditor({ id, value, onChange, invalid = false, placeholder }: RichTextEditorProps) {
  // A new list on every render would make the editor rebuild itself, losing the selection and the scroll position.
  const extensions = useMemo(() => [...EXTENSIONS, Placeholder.configure({ placeholder })], [placeholder]);
  const editor = useEditor({
    extensions,
    content: value,
    immediatelyRender: false,
    editorProps: { attributes: { id: id ?? "", dir: "rtl", class: "rich-content min-h-48 px-4 py-3 outline-none" } },
    onUpdate: ({ editor: instance }) => onChange(instance.isEmpty ? "" : instance.getHTML()),
  });

  useEffect(() => (editor ? attachDragAutoScroll(editor) : undefined), [editor]);

  return (
    <div className={cn("overflow-clip rounded-xl border bg-surface", invalid ? "border-danger" : "border-border focus-within:border-primary")}>
      {editor && <RichTextToolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}

"use client";

import { Paperclip, SendHorizontal, X } from "lucide-react";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { PasteZone } from "@/components/ui/paste-zone";
import { cn } from "@/lib/cn";
import { formatFileSize } from "@/lib/format";
import { strings } from "@/lib/strings";

const MAX_FILES = 3;

interface ChatComposerProps {
  disabled?: boolean;
  /** Resolves true when the message was accepted (the composer then clears itself). */
  onSend: (body: string, files: File[]) => Promise<boolean>;
}

/** Chat input: Enter sends, Shift+Enter adds a line; attachments appear as removable chips. */
export function ChatComposer({ disabled, onSend }: ChatComposerProps) {
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const canSend = !disabled && !sending && (body.trim().length > 0 || files.length > 0);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSend) return;
    setSending(true);
    const ok = await onSend(body.trim(), files);
    setSending(false);
    if (ok) {
      setBody("");
      setFiles([]);
      if (area.current) area.current.style.height = "auto";
    }
    area.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  };

  const grow = (element: HTMLTextAreaElement) => {
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 border-t border-border bg-surface-raised p-3">
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="flex items-center gap-1.5 rounded-full bg-primary-soft py-1 ps-3 pe-1 text-xs text-primary-ink">
              <span className="max-w-32 truncate">{file.name}</span>
              <span className="text-fg-muted">{formatFileSize(file.size)}</span>
              <button type="button" aria-label="حذف پیوست" onClick={() => setFiles((list) => list.filter((_, i) => i !== index))} className="rounded-full p-1 hover:bg-surface-raised">
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
        <button
          type="button"
          aria-label={strings.attachments}
          disabled={disabled || files.length >= MAX_FILES}
          onClick={() => picker.current?.click()}
          className="transition-smooth flex size-11 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-primary-ink disabled:opacity-40"
        >
          <Paperclip className="size-5" />
        </button>
        <PasteZone button={false} className="sr-only">
        <input
          ref={picker}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,application/pdf"
          className="sr-only"
          onChange={(event) => {
            setFiles((list) => [...list, ...Array.from(event.target.files ?? [])].slice(0, MAX_FILES));
            event.target.value = "";
          }}
        />
        </PasteZone>
        <textarea
          ref={area}
          value={body}
          rows={1}
          disabled={disabled}
          aria-label={strings.message}
          placeholder="پیام خود را بنویسید..."
          onChange={(event) => {
            setBody(event.target.value);
            grow(event.target);
          }}
          onKeyDown={onKeyDown}
          className="max-h-40 min-h-11 min-w-0 flex-1 resize-none rounded-3xl border border-border bg-surface px-4 py-2.5 text-sm leading-6 outline-none transition-colors focus:border-primary disabled:opacity-50"
        />
        <button
          type="submit"
          aria-label={strings.send}
          disabled={!canSend}
          className={cn(
            "transition-smooth flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-fg",
            "hover:bg-primary-strong active:scale-90 disabled:bg-surface-sunken disabled:text-fg-muted",
          )}
        >
          <SendHorizontal className="size-5 rtl:-scale-x-100" />
        </button>
      </div>
    </form>
  );
}

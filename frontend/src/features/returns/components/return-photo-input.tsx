"use client";

import { ImagePlus } from "lucide-react";
import { useState } from "react";

import { PasteZone } from "@/components/ui/paste-zone";
import { fieldClass } from "@/features/community/lib/field-class";
import { formatNumber } from "@/lib/format";

interface ReturnPhotoInputProps {
  required: boolean;
  error?: string;
}

/** Evidence photos; the chosen files are read from the form on submit (input name `photos`). */
export function ReturnPhotoInput({ required, error }: ReturnPhotoInputProps) {
  const [count, setCount] = useState(0);
  return (
    <div>
      <label htmlFor="photos" className="mb-1 flex items-center gap-1.5 text-xs text-fg-muted">
        <ImagePlus className="size-4" aria-hidden />
        تصاویر کالا و بسته {required ? "(الزامی برای دلیل انتخاب‌شده)" : "(اختیاری)"}
      </label>
      <PasteZone>
      <input
        id="photos" name="photos" type="file" multiple accept="image/png,image/jpeg,image/webp"
        onChange={(event) => setCount(event.target.files?.length ?? 0)} className={fieldClass}
      />
      </PasteZone>
      {count > 0 && <p className="mt-1 text-xs text-fg-muted">{formatNumber(count)} تصویر انتخاب شد.</p>}
      {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useWatch, type Control, type UseFormRegister } from "react-hook-form";

import { PasteZone } from "@/components/ui/paste-zone";
import { SquareImage } from "@/components/ui/square-image";
import type { FormValues } from "@/features/admin/lib/fields";
import { mediaUrl } from "@/lib/media";

interface ImageFieldProps {
  id: string;
  name: string;
  register: UseFormRegister<FormValues>;
  control: Control<FormValues>;
  currentImage?: string | null;
  className: string;
}

/** Local address of the chosen file, released when another one replaces it. */
function usePreview(files: unknown): string | null {
  const file = files instanceof FileList ? files[0] : undefined;
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPreview({ file, url: String(reader.result) });
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);
  return file && preview?.file === file ? preview.url : null;
}

/** Image input of the admin forms: pick or paste a picture and see it (or the stored one) before saving. */
export function ImageField({ id, name, register, control, currentImage, className }: ImageFieldProps) {
  const preview = usePreview(useWatch({ control, name }));
  const shown = preview ?? mediaUrl(currentImage);
  return (
    <div className="flex items-start gap-3">
      {shown && <SquareImage src={shown} alt={preview ? "تصویر انتخاب‌شده" : "تصویر فعلی"} className="size-16" />}
      <PasteZone className="flex-1"><input id={id} type="file" accept="image/*" {...register(name)} className={className} /></PasteZone>
    </div>
  );
}

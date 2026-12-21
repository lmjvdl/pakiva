"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { ModerationNotice } from "@/features/community/components/moderation-notice";
import { usePrivateData } from "@/features/community/lib/private-data";
import { compressImage } from "@/features/buyer-photos/lib/compress-image";
import {
  MAX_CAPTION_LENGTH,
  myBuyerPhotosSchema,
  ownSubmissionSchema,
  uploadFormSchema,
  type UploadFormValues,
} from "@/features/buyer-photos/schemas";
import { notify, requestJson } from "@/lib/api/client";
import { strings } from "@/lib/strings";

const fieldClass = "h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none transition-smooth focus:border-primary";

/** Build the multipart body: photos and their captions repeat in the same order. */
async function buildBody(values: UploadFormValues): Promise<FormData> {
  const body = new FormData();
  const files = await Promise.all(values.items.map((item) => compressImage(item.file)));
  files.forEach((file) => body.append("photos", file));
  values.items.forEach((item) => body.append("captions", item.caption.trim()));
  return body;
}

function UploadForm({ slug, remaining, onDone }: { slug: string; remaining: number; onDone: () => void }) {
  const { control, register, handleSubmit, formState } = useForm<UploadFormValues>({
    resolver: zodResolver(uploadFormSchema),
    defaultValues: { items: [] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const pick = (files: FileList | null) => {
    Array.from(files ?? []).slice(0, remaining - fields.length).forEach((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      append({ file, preview, caption: "" });
    });
  };
  const drop = (index: number) => {
    const preview = fields[index]?.preview;
    if (preview) {
      URL.revokeObjectURL(preview);
      previews.current.delete(preview);
    }
    remove(index);
  };

  const onSubmit = handleSubmit(async (values) => {
    const result = await requestJson({ method: "POST", path: `/buyer-photos/products/${encodeURIComponent(slug)}/`, body: await buildBody(values), schema: ownSubmissionSchema });
    notify(result);
    if (result.ok) onDone();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <p className="text-sm leading-7 text-fg-muted">{strings.buyerPhotoHint}</p>
      <ul className="flex flex-col gap-3">
        {fields.map((field, index) => (
          <li key={field.id} className="flex items-start gap-3 rounded-card border border-border p-2">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-surface-sunken">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview, not optimisable by next/image */}
              <img src={field.preview} alt="" className="size-full object-cover" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <input
                aria-label={strings.buyerPhotoCaption}
                placeholder={strings.buyerPhotoCaption}
                maxLength={MAX_CAPTION_LENGTH}
                {...register(`items.${index}.caption`)}
                className={fieldClass}
              />
            </div>
            <button type="button" aria-label={strings.buyerPhotoRemove} onClick={() => drop(index)} className="rounded-full p-2 text-fg-muted hover:bg-surface-sunken">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {fields.length < remaining && (
        <label className="transition-smooth flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm text-fg-muted hover:border-primary hover:text-primary-ink">
          <ImagePlus className="size-5" aria-hidden />
          {strings.buyerPhotoPick}
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => { pick(event.target.files); event.target.value = ""; }} />
        </label>
      )}
      <Button type="submit" disabled={fields.length === 0 || formState.isSubmitting}>{strings.buyerPhotoSubmit}</Button>
    </form>
  );
}

/** Entry point to send buyer photos: a login link for guests, an upload sheet for buyers, nothing for non-buyers. */
export function BuyerPhotoUpload({ slug }: { slug: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { state, reload } = usePrivateData(`/buyer-photos/products/${encodeURIComponent(slug)}/mine/`, myBuyerPhotosSchema);

  if (state.status === "guest") {
    return (
      <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="w-fit text-sm text-primary-ink hover:underline">{strings.buyerPhotoLogin}</Link>
    );
  }
  if (state.status !== "ready" || !state.data.has_purchased) return null;
  const { submissions, remaining } = state.data;
  const waiting = submissions.filter((submission) => submission.status !== "approved");

  const removeSubmission = async (id: number) => {
    const result = await requestJson({ method: "DELETE", path: `/buyer-photos/${id}/`, schema: z.null() });
    notify(result);
    if (result.ok) reload();
  };

  return (
    <div className="flex flex-col gap-2">
      {remaining > 0 && (
        <Button variant="soft" onClick={() => setOpen(true)} className="self-start"><ImagePlus className="size-4" aria-hidden />{strings.buyerPhotoUpload}</Button>
      )}
      {waiting.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold text-fg-muted">{strings.buyerPhotoMine}</p>
          {waiting.map((submission) => (
            <div key={submission.id} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <ModerationNotice status={submission.status} statusLabel={submission.status_label} reason={submission.rejection_reason} />
              </div>
              <button type="button" aria-label={strings.remove} onClick={() => void removeSubmission(submission.id)} className="rounded-full p-2 text-fg-muted hover:bg-surface-sunken">
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={strings.buyerPhotoTitle}>
        {open && <UploadForm slug={slug} remaining={remaining} onDone={() => { setOpen(false); reload(); }} />}
      </Sheet>
    </div>
  );
}

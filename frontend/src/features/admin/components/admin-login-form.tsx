"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { notify, postJson } from "@/lib/api/client";
import { FieldError } from "@/features/admin/components/ui/field-error";
import { splitServerErrors } from "@/features/admin/lib/server-errors";

const schema = z.object({
  username: z.string().trim().min(1, "نام کاربری را وارد کنید."),
  password: z.string().min(1, "رمز عبور را وارد کنید."),
});
const LOGIN_FIELDS = ["username", "password"];
type Values = z.infer<typeof schema>;

const inputClass = "h-12 w-full rounded-xl border border-border bg-surface px-4 text-sm outline-none transition-smooth focus:border-primary";

/** Superuser login. Errors/successes are the backend's messages. */
export function AdminLoginForm() {
  const router = useRouter();
  const { register, handleSubmit, setError, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { username: "", password: "" } });
  const onSubmit = handleSubmit(async (values) => {
    const result = await postJson("/admin-session/login", values, z.unknown(), "");
    notify(result);
    if (!result.ok) {
      const { fields, general } = splitServerErrors(result.errors, LOGIN_FIELDS);
      if (fields.username) setError("username", { type: "server", message: fields.username });
      const passwordMessage = fields.password ?? general;
      if (passwordMessage) setError("password", { type: "server", message: passwordMessage });
      return;
    }
    router.replace("/admin");
    router.refresh();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full max-w-sm flex-col gap-4 rounded-card border border-border bg-surface-raised p-6 shadow-card">
      <div>
        <label htmlFor="username" className="mb-1 block text-xs text-fg-muted">نام کاربری</label>
        <input id="username" dir="ltr" autoComplete="username" autoFocus {...register("username")} className={inputClass} />
        <FieldError message={formState.errors.username?.message} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-xs text-fg-muted">رمز عبور</label>
        <input id="password" type="password" dir="ltr" autoComplete="current-password" {...register("password")} className={inputClass} />
        <FieldError message={formState.errors.password?.message} />
      </div>
      <Button type="submit" disabled={formState.isSubmitting} className="h-12">ورود</Button>
    </form>
  );
}

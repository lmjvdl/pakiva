"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";

/** Password field with a button that shows what was typed; always written left to right. */
export function PasswordInput(props: Omit<ComponentProps<"input">, "type" | "dir">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div dir="ltr" className="relative">
      <input {...props} type={shown ? "text" : "password"} dir="ltr" />
      <button type="button" aria-label={shown ? "پنهان کردن رمز" : "نمایش رمز"} aria-pressed={shown} onClick={() => setShown((value) => !value)} className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-fg-muted hover:text-fg">
        <Icon aria-hidden className="size-5" />
      </button>
    </div>
  );
}

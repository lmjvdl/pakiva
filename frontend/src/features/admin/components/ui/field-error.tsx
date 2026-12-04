import { cn } from "@/lib/cn";

interface FieldErrorProps {
  message?: string;
  id?: string;
  className?: string;
}

/** Error line rendered directly under the input it belongs to. */
export function FieldError({ message, id, className }: FieldErrorProps) {
  if (!message) return null;
  return <p id={id} role="alert" className={cn("mt-1 text-xs text-danger", className)}>{message}</p>;
}

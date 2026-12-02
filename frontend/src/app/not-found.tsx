import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-6xl font-black text-primary-ink">۴۰۴</p>
      <h1 className="text-lg font-bold">صفحه‌ای که دنبالش بودید پیدا نشد.</h1>
      <Link href="/" className="rounded-xl bg-primary px-5 py-2.5 text-sm text-primary-fg">
        بازگشت به خانه
      </Link>
    </main>
  );
}

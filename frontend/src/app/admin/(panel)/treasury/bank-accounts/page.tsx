import { MoneyAccountsScreen } from "@/features/treasury/components/money-accounts-screen";

export const metadata = { title: "حساب‌های بانکی" };

export default function Page() {
  return <MoneyAccountsScreen kind="bank-accounts" />;
}

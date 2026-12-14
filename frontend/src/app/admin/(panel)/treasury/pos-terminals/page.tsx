import { MoneyAccountsScreen } from "@/features/treasury/components/money-accounts-screen";

export const metadata = { title: "کارتخوان‌ها" };

export default function Page() {
  return <MoneyAccountsScreen kind="pos-terminals" />;
}

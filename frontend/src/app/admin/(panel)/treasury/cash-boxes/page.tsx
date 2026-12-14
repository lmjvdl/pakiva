import { MoneyAccountsScreen } from "@/features/treasury/components/money-accounts-screen";

export const metadata = { title: "صندوق‌ها" };

export default function Page() {
  return <MoneyAccountsScreen kind="cash-boxes" />;
}

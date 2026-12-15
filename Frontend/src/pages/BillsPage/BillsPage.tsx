import { useAccountOptions } from "@/features/accounts";
import { BillsView } from "@/features/bills";

export default function BillsPage() {
  const accountOptions = useAccountOptions();
  return <BillsView accountOptions={accountOptions} />;
}

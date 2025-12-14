// app/accounting/page.tsx
import DashboardLayout from "@/components/DashboardLayout";
import AccountingClient from "./AccountingClient";

export default function AccountingPage() {
  return (
    <DashboardLayout title="Finansal Genel Bakış">
      <AccountingClient />
    </DashboardLayout>
  );
}

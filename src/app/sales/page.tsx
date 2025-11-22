import DashboardLayout from '@/components/DashboardLayout';
import EmptyModule from '@/components/EmptyModule';

export default function SalesPage() {
  return (
    <DashboardLayout title="Satış & POS Yönetimi">
      <EmptyModule moduleName="Satış & POS" assignee="Frontend Ekibi 2" />
    </DashboardLayout>
  );
}
import DashboardLayout from '@/components/DashboardLayout';
import EmptyModule from '@/components/EmptyModule';

export default function ProcurementPage() {
  return (
    <DashboardLayout title="Satın Alma Yönetimi">
      <EmptyModule moduleName="Satın Alma" assignee="Backend Ekibi" />
    </DashboardLayout>
  );
}
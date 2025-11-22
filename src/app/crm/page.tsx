import DashboardLayout from '@/components/DashboardLayout';
import EmptyModule from '@/components/EmptyModule';

export default function CRMPage() {
  return (
    <DashboardLayout title="Müşteri İlişkileri (CRM)">
      <EmptyModule moduleName="CRM" assignee="Frontend Ekibi 2" />
    </DashboardLayout>
  );
}
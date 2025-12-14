import DashboardLayout from '@/components/DashboardLayout';
import EmptyModule from '@/components/EmptyModule';

export default function MaintenancePage() {
  return (
    <DashboardLayout title="Bakım ve Onarım">
      <EmptyModule moduleName="Bakım Yönetimi" assignee="Stajyer Ekibi" />
    </DashboardLayout>
  );
}
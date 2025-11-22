import DashboardLayout from '@/components/DashboardLayout';
import EmptyModule from '@/components/EmptyModule';

export default function QualityPage() {
  return (
    <DashboardLayout title="Kalite Kontrol">
      <EmptyModule moduleName="Kalite Yönetimi" assignee="QA Ekibi" />
    </DashboardLayout>
  );
}
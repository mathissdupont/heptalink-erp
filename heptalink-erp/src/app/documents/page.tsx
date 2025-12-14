import DashboardLayout from '@/components/DashboardLayout';
import EmptyModule from '@/components/EmptyModule';

export default function DocumentsPage() {
  return (
    <DashboardLayout title="Doküman Yönetimi">
      <EmptyModule moduleName="Doküman Arşivi" assignee="Arşiv Ekibi" />
    </DashboardLayout>
  );
}
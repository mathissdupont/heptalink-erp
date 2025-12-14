import DashboardLayout from '@/components/DashboardLayout';
import EmptyModule from '@/components/EmptyModule';

export default function ProjectsPage() {
  return (
    <DashboardLayout title="Proje Yönetimi">
      <EmptyModule moduleName="Proje Takibi" assignee="Yazılım Ekibi" />
    </DashboardLayout>
  );
}
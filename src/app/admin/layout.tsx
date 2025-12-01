import DashboardLayout from "@/components/DashboardLayout";

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <DashboardLayout title="Heptalink ERP - Yönetici Paneli">
            {children}
        </DashboardLayout>
    );
}

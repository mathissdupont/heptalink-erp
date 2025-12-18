"use client";
import RoleGuard from "@/components/RoleGuard";
import Home from "@/app/admin/dashboard/page";

export default function AdminDashboard() {
  return (
    <RoleGuard allow={["admin"]}>
      {/* BURAYA senin mevcut DashboardLayout’lu içeriğin aynen */}
      <div>
        <Home />
      </div>
    </RoleGuard>
  );
}

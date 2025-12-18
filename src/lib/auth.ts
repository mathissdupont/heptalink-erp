export type Role = "admin" | "manager" | "employee" | string;

export type AuthUser = {
  id?: string | number;
  email?: string;
  role?: Role;
  is_superuser?: boolean;
  full_name?: string;
};

export const getToken = () => {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("admin_token") ||
    localStorage.getItem("access_token")
  );
};

export const getUser = (): AuthUser | null => {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("admin_user") || localStorage.getItem("user");
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
};

export const normalizeRole = (role?: string): Role => {
  if (!role) return "employee";
  const r = role.trim().toLowerCase();
  if (r === "admin") return "admin";
  if (r === "manager") return "manager";
  if (r === "employee") return "employee";
  if (r === "yönetici" || r === "yonetici") return "manager";
  if (r === "çalışan" || r === "calisan") return "employee";
  return r;
};

export const getDashboardPathByRole = (role?: string) => {
  const rr = normalizeRole(role);
  if (rr === "admin") return "/dashboard/admin";
  if (rr === "manager") return "/dashboard/manager";
  return "/dashboard/personnel";
};

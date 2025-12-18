"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getToken, getUser, normalizeRole } from "@/lib/auth";

export default function RoleGuard({
  allow,
  children,
}: {
  allow: string[]; // ["admin"], ["admin","manager"]
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const token = getToken();
    const user = getUser();

    if (!token) {
      router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
      return;
    }

    const role = normalizeRole(user?.role);
    if (!allow.map(a => a.toLowerCase()).includes(role.toLowerCase())) {
      // yetkisizse kendi dashboard’una at
      if (role === "admin") router.replace("/dashboard/admin");
      else if (role === "manager") router.replace("/dashboard/manager");
      else router.replace("/dashboard/personnel");
    }
  }, [router, pathname, allow]);

  return <>{children}</>;
}

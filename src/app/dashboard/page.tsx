"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken, getUser, getDashboardPathByRole } from "@/lib/auth";

export default function DashboardIndex() {
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getUser();

    if (!token) {
      router.replace(`/login?returnTo=${encodeURIComponent("/dashboard")}`);
      return;
    }

    router.replace(getDashboardPathByRole(user?.role));
  }, [router]);

  return null;
}

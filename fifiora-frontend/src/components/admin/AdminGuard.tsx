"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchCurrentUser } from "@/services/auth.service";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        const me = await fetchCurrentUser();
        if (cancelled) return;

        // fetchCurrentUser does not return role in our frontend User type,
        // so we call the backend /auth/me and inspect role from the JWT payload.
        const token =
          typeof window !== "undefined"
            ? window.localStorage.getItem("fifiora_admin_token")
            : null;

        if (!token) {
          router.replace("/fifiora/login");
          return;
        }

        const payload = JSON.parse(atob(token.split(".")[1]));
        if (payload.role !== "OWNER") {
          router.replace("/fifiora/login");
          return;
        }

        setReady(true);
      } catch {
        if (!cancelled) router.replace("/fifiora/login");
      }
    }

    check();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FCE4EF] text-sm text-primary">
        Checking admin access...
      </div>
    );
  }

  return <>{children}</>;
}
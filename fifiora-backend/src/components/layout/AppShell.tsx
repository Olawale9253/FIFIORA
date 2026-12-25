"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Footer } from "./Footer";

interface AppShellProps {
  children: ReactNode;
  topbarContent?: ReactNode;
  searchValue?: string;
}

export function AppShell({
  children,
  topbarContent,
  searchValue,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-h-screen flex-col bg-background lg:pl-64">
        <Topbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          content={topbarContent}
          searchValue={searchValue}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">{children}</div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
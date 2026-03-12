"use client";

import { Sidebar } from "@/components/sidebar";
import { TopNav } from "@/components/top-nav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#060609]">
      <Sidebar />
      <main className="pl-[260px]">
        <TopNav />
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}

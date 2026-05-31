"use client";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { PlatformSidebar } from "./platform-sidebar";
import { AppTopBar, APP_HEADER_HEIGHT } from "./app-topbar";

type PlatformShellProps = {
  children: React.ReactNode;
  userName?: string;
};

export function PlatformShell({ children, userName }: PlatformShellProps) {
  return (
    <SidebarProvider
      className="min-h-svh flex-col"
      style={{ "--header-height": APP_HEADER_HEIGHT } as React.CSSProperties}
    >
      <AppTopBar
        userName={userName}
        tenantName="平台管理"
        brandHref="/admin/tenants"
      />
      <div className="flex min-h-0 w-full flex-1">
        <PlatformSidebar />
        <SidebarInset className="min-h-[calc(100svh-var(--header-height))] bg-[#f4f6fb]">
          <div className="flex flex-1 flex-col gap-4 px-5 pb-5 pt-2">{children}</div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

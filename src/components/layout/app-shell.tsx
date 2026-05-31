"use client";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { AppTopBar, APP_HEADER_HEIGHT } from "./app-topbar";
import { AppBreadcrumb } from "./app-breadcrumb";
import type { RoleCode } from "@/lib/rbac/permissions";
import { ReadOnlyProvider } from "./read-only-context";
import { isReadOnly } from "@/lib/rbac/permissions";

type AppShellProps = {
  children: React.ReactNode;
  userName?: string;
  tenantName?: string;
  roles: RoleCode[];
};

export function AppShell({ children, userName, tenantName, roles }: AppShellProps) {
  const readOnly = isReadOnly(roles);

  return (
    <ReadOnlyProvider readOnly={readOnly}>
      <SidebarProvider
        className="min-h-svh flex-col"
        style={{ "--header-height": APP_HEADER_HEIGHT } as React.CSSProperties}
      >
        <AppTopBar userName={userName} tenantName={tenantName} />
        <div className="flex min-h-0 w-full flex-1">
          <AppSidebar roles={roles} />
          <SidebarInset className="min-h-[calc(100svh-var(--header-height))] bg-[#f4f6fb]">
            <div className="flex flex-1 flex-col gap-3 px-5 pb-5 pt-2">
              {readOnly && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
                  当前为只读账号，浏览模式下不可进行编辑、生成与导出操作。
                </div>
              )}
              <AppBreadcrumb />
              {children}
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </ReadOnlyProvider>
  );
}

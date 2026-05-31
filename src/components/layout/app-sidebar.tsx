"use client";

import {
  LayoutDashboard,
  Users,
  FileText,
  Target,
  Lightbulb,
  PenLine,
  Share2,
  Activity,
  AlertTriangle,
  Coins,
  BookOpen,
  Database,
  BarChart3,
  Settings,
  Shield,
  Link2,
  ScanSearch,
  Briefcase,
  LineChart,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarRail,
} from "@/components/ui/sidebar";
import type { LucideIcon } from "lucide-react";
import type { RoleCode } from "@/lib/rbac/permissions";
import { appNavGroups, filterNavGroupsForRoles } from "@/config/app-nav";
import { SidebarCollapseFooter } from "./sidebar-collapse-footer";
import {
  SidebarNavGroups,
  type SidebarNavGroup,
} from "./sidebar-nav-groups";

const groupIcons: Record<string, LucideIcon> = {
  工作台: LayoutDashboard,
  核心业务: Briefcase,
  运营监测: LineChart,
  知识与扩展: BookOpen,
  系统: Settings,
};

const itemIcons: Record<string, LucideIcon> = {
  "/": LayoutDashboard,
  "/clients": Users,
  "/reports": FileText,
  "/campaigns": Target,
  "/strategies": Lightbulb,
  "/contents": PenLine,
  "/media": Share2,
  "/monitoring": Activity,
  "/negative-events": AlertTriangle,
  "/analytics": BarChart3,
  "/knowledge": BookOpen,
  "/sources": Database,
  "/hallucinations": ScanSearch,
  "/integrations": Link2,
  "/credits": Coins,
  "/settings": Settings,
  "/audit": Shield,
};

export function AppSidebar({ roles }: { roles: RoleCode[] }) {
  const visibleGroups: SidebarNavGroup[] = filterNavGroupsForRoles(
    appNavGroups,
    roles
  ).map((group) => ({
    label: group.label,
    icon: groupIcons[group.label] ?? LayoutDashboard,
    items: group.items.map((item) => ({
      ...item,
      icon: itemIcons[item.href],
    })),
  }));

  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="gap-0 px-2 py-3 group-data-[collapsible=icon]:px-1.5 group-data-[collapsible=icon]:py-2">
        <SidebarNavGroups groups={visibleGroups} />
      </SidebarContent>
      <SidebarCollapseFooter />
      <SidebarRail />
    </Sidebar>
  );
}

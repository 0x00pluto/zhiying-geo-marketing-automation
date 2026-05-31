"use client";

import { Building2, Coins, Tags, Settings2 } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarRail,
} from "@/components/ui/sidebar";
import { SidebarCollapseFooter } from "./sidebar-collapse-footer";
import { SidebarNavGroups } from "./sidebar-nav-groups";

const navGroups = [
  {
    label: "运营管理",
    icon: Settings2,
    items: [
      { title: "租户管理", href: "/admin/tenants", icon: Building2 },
      { title: "扣点定价", href: "/admin/pricing", icon: Tags },
      { title: "积分充值", href: "/admin/credits", icon: Coins },
    ],
  },
];

export function PlatformSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="gap-0 px-2 py-3 group-data-[collapsible=icon]:px-1.5 group-data-[collapsible=icon]:py-2">
        <SidebarNavGroups groups={navGroups} />
      </SidebarContent>
      <SidebarCollapseFooter />
      <SidebarRail />
    </Sidebar>
  );
}

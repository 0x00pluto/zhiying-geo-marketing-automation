"use client";

import { PanelLeftClose } from "lucide-react";
import {
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

export function SidebarCollapseFooter() {
  const { toggleSidebar } = useSidebar();

  return (
    <SidebarFooter className="mt-auto border-t border-border/60 px-2 py-3 group-data-[collapsible=icon]:px-1.5">
      <SidebarMenu className="group-data-[collapsible=icon]:items-center">
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip="收起导航"
            onClick={toggleSidebar}
            className="h-10 rounded-lg px-3 text-muted-foreground hover:text-foreground group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-2!"
          >
            <PanelLeftClose className="size-4" />
            <span>收起导航</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  );
}

"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { HelpCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { PRODUCT_SHORT_NAME } from "@/lib/brand";
import { NotificationBell } from "./notification-bell";

export const APP_HEADER_HEIGHT = "3.5rem";

type AppTopBarProps = {
  brandTitle?: string;
  brandHref?: string;
  userName?: string;
  tenantName?: string;
};

const profileMenuItemClass =
  "h-11 cursor-pointer rounded-none px-5 text-sm text-foreground focus:bg-[#f5f6f7] focus:text-foreground data-[variant=destructive]:focus:bg-[#f5f6f7]";

export function AppTopBar({
  brandTitle = PRODUCT_SHORT_NAME,
  brandHref = "/",
  userName = "用户",
  tenantName,
}: AppTopBarProps) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full shrink-0 bg-white">
      {/* 左侧品牌区：宽度与侧栏对齐，搜索不挤占名称 */}
      <div
        className={cn(
          "flex shrink-0 items-center overflow-hidden px-4 transition-[width] duration-200 ease-linear md:px-5",
          collapsed
            ? "md:w-(--sidebar-width-icon) md:justify-center md:px-0"
            : "md:w-(--sidebar-width)"
        )}
      >
        <Link
          href={brandHref}
          className={cn(
            "flex min-w-0 items-center transition-opacity hover:opacity-90",
            collapsed ? "md:justify-center" : "gap-3"
          )}
        >
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            G
          </div>
          <span
            className={cn(
              "truncate whitespace-nowrap text-lg font-bold tracking-tight text-[#1f2329] md:text-[18px]",
              collapsed && "md:hidden"
            )}
          >
            {brandTitle}
          </span>
        </Link>
      </div>

      {/* 右侧主内容顶栏：搜索与内容区左缘对齐 */}
      <div className="flex min-w-0 flex-1 items-center gap-4 px-4 md:px-5">
        <div className="hidden min-w-0 flex-1 md:flex md:max-w-xl">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8f959e]" />
            <Input
              placeholder="搜索客户、报告、内容..."
              className="h-9 border-transparent bg-[#f5f6f7] pl-9 text-sm focus-visible:border-[#dee0e3] focus-visible:bg-white"
            />
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-9 text-[#646a73] hover:bg-[#f5f6f7] hover:text-[#1f2329]"
          >
            <HelpCircle className="size-4" />
          </Button>
          <NotificationBell />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-10 gap-2 rounded-lg px-2.5 hover:bg-[#f5f6f7]"
              >
                <Avatar className="size-8">
                  <AvatarFallback className="bg-primary/10 text-sm font-medium text-primary">
                    {userName.slice(0, 1)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden flex-col items-start text-left sm:flex">
                  <span className="text-sm font-medium leading-tight text-[#1f2329]">
                    {userName}
                  </span>
                  {tenantName && (
                    <span className="text-xs leading-tight text-[#8f959e]">
                      {tenantName}
                    </span>
                  )}
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className={cn(
                "w-[300px] overflow-hidden rounded-xl border border-border/60 bg-popover p-0 shadow-[0_8px_24px_rgba(31,35,41,0.12)] ring-0"
              )}
            >
              <div className="flex items-center gap-3 px-5 py-4">
                <Avatar className="size-12 shrink-0">
                  <AvatarFallback className="bg-primary/10 text-base font-semibold text-primary">
                    {userName.slice(0, 1)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold leading-6 text-foreground">
                    {userName}
                  </p>
                  {tenantName && (
                    <p className="truncate text-sm leading-5 text-muted-foreground">
                      {tenantName}
                    </p>
                  )}
                </div>
              </div>

              <div className="h-px bg-border/80" />

              <div className="py-1">
                <DropdownMenuItem asChild className={profileMenuItemClass}>
                  <Link href="/settings">个人设置</Link>
                </DropdownMenuItem>
              </div>

              <div className="h-px bg-border/80" />

              <div className="py-1">
                <DropdownMenuItem
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className={profileMenuItemClass}
                >
                  退出登录
                </DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

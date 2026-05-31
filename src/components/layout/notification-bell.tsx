"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/actions/notifications";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  createdAt: string;
};

const typeLabels: Record<string, string> = {
  negative_alert: "负面预警",
  low_balance: "积分预警",
};

export function NotificationBell() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  async function loadNotifications() {
    const data = await fetchNotifications();
    setItems(data.items);
    setUnreadCount(data.unreadCount);
  }

  useEffect(() => {
    void loadNotifications();
  }, []);

  useEffect(() => {
    if (open) void loadNotifications();
  }, [open]);

  function handleMarkRead(id: string) {
    startTransition(async () => {
      await markNotificationAsRead(id);
      await loadNotifications();
      router.refresh();
    });
  }

  function handleMarkAllRead() {
    startTransition(async () => {
      await markAllNotificationsAsRead();
      toast.success("已全部标为已读");
      await loadNotifications();
      router.refresh();
    });
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-9 text-[#646a73] hover:bg-[#f5f6f7] hover:text-[#1f2329]"
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <Badge className="absolute -right-0.5 -top-0.5 size-4 justify-center rounded-full p-0 text-[10px]">
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>通知中心</span>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              disabled={pending}
              onClick={handleMarkAllRead}
            >
              全部已读
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            暂无通知
          </p>
        ) : (
          items.slice(0, 8).map((item) => (
            <DropdownMenuItem
              key={item.id}
              className="flex cursor-default flex-col items-start gap-1 px-3 py-2.5"
              onClick={() => !item.read && handleMarkRead(item.id)}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-sm font-medium",
                    !item.read && "text-foreground"
                  )}
                >
                  {item.title}
                </span>
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  {typeLabels[item.type] ?? item.type}
                </span>
              </div>
              <p className="line-clamp-2 text-xs text-muted-foreground">
                {item.body}
              </p>
              <span className="text-[10px] text-muted-foreground">
                {new Date(item.createdAt).toLocaleString("zh-CN")}
              </span>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

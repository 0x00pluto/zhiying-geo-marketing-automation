"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, CheckCircle2, Loader2, Play } from "lucide-react";
import { toast } from "sonner";
import {
  archiveCampaign,
  updateCampaignStatus,
  type CampaignStatus,
} from "@/actions/campaigns";
import { useReadOnly } from "@/components/layout/read-only-context";
import { Button } from "@/components/ui/button";

const statusActions: Partial<
  Record<
    CampaignStatus,
    Array<{ label: string; status: CampaignStatus; icon: typeof Play }>
  >
> = {
  draft: [{ label: "启动", status: "active", icon: Play }],
  active: [
    { label: "标记完成", status: "completed", icon: CheckCircle2 },
    { label: "归档", status: "archived", icon: Archive },
  ],
  completed: [{ label: "归档", status: "archived", icon: Archive }],
};

export function CampaignStatusActions({
  campaignId,
  status,
}: {
  campaignId: string;
  status: CampaignStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const readOnly = useReadOnly();
  const actions = statusActions[status] ?? [];

  if (readOnly) return null;

  function handleStatusChange(nextStatus: CampaignStatus) {
    startTransition(async () => {
      try {
        if (nextStatus === "archived") {
          await archiveCampaign(campaignId);
        } else {
          await updateCampaignStatus(campaignId, nextStatus);
        }
        toast.success("状态已更新");
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "操作失败");
      }
    });
  }

  if (status === "archived" || actions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">该营销目标已归档，无法继续变更状态。</p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <Button
          key={action.status}
          variant={action.status === "archived" ? "outline" : "default"}
          disabled={pending}
          onClick={() => handleStatusChange(action.status)}
        >
          {pending ? (
            <Loader2 className="animate-spin" />
          ) : (
            <action.icon />
          )}
          {action.label}
        </Button>
      ))}
    </div>
  );
}

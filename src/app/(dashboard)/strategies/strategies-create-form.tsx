"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useReadOnly } from "@/components/layout/read-only-context";

type CampaignOption = {
  id: string;
  name: string;
  clientName: string;
  status: string;
};

type Props = {
  campaigns: CampaignOption[];
  createStrategy: (campaignId: string) => Promise<{ id: string }>;
};

export function StrategiesCreateForm({ campaigns, createStrategy }: Props) {
  const router = useRouter();
  const readOnly = useReadOnly();
  const [open, setOpen] = useState(false);
  const [campaignId, setCampaignId] = useState("");
  const [pending, startTransition] = useTransition();

  function handleCreate() {
    if (!campaignId) {
      toast.error("请选择营销目标");
      return;
    }
    startTransition(async () => {
      try {
        const { id } = await createStrategy(campaignId);
        toast.success("策略已创建");
        setOpen(false);
        router.push(`/strategies/${id}`);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "创建失败");
      }
    });
  }

  if (readOnly) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          新建策略
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新建发布策略</DialogTitle>
          <DialogDescription>
            选择已创建的营销目标，系统将为客户工作区创建策略草稿
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <Label>营销目标</Label>
          <Select value={campaignId} onValueChange={setCampaignId}>
            <SelectTrigger>
              <SelectValue placeholder="选择营销目标" />
            </SelectTrigger>
            <SelectContent>
              {campaigns.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name} · {c.clientName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {campaigns.length === 0 && (
            <p className="text-xs text-muted-foreground">
              请先在「营销目标」中创建活动
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button onClick={handleCreate} disabled={pending || !campaignId}>
            {pending ? "创建中..." : "确认创建"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

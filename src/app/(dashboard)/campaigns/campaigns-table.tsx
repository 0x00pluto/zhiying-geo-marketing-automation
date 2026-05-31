"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type CampaignRow = {
  id: string;
  name: string;
  clientName: string;
  direction: string;
  startDate: string | null;
  endDate: string | null;
  qaCount: number;
  newsCount: number;
  priority: string | null;
  status: string;
  updatedAt: string;
};

const campaignStatusLabels: Record<string, string> = {
  draft: "草稿",
  active: "进行中",
  completed: "已完成",
  archived: "已归档",
};

function campaignStatusVariant(status: string) {
  switch (status) {
    case "active":
      return "default" as const;
    case "completed":
      return "secondary" as const;
    default:
      return "outline" as const;
  }
}

const priorityLabels: Record<string, string> = {
  high: "高",
  medium: "中",
  low: "低",
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("zh-CN");
}

function formatPeriod(start?: string | null, end?: string | null) {
  if (!start && !end) return "—";
  const startText = start
    ? new Date(start).toLocaleDateString("zh-CN")
    : "未设";
  const endText = end ? new Date(end).toLocaleDateString("zh-CN") : "未设";
  return `${startText} ~ ${endText}`;
}

export function CampaignsTable({
  campaigns,
  showArchived,
}: {
  campaigns: CampaignRow[];
  showArchived: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function toggleArchived(checked: boolean) {
    const params = new URLSearchParams(searchParams.toString());
    if (checked) params.set("archived", "1");
    else params.delete("archived");
    router.push(`/campaigns?${params.toString()}`);
  }

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <Checkbox
          id="show-archived"
          checked={showArchived}
          onCheckedChange={(v) => toggleArchived(v === true)}
        />
        <Label htmlFor="show-archived" className="text-sm font-normal">
          显示已归档目标
        </Label>
      </div>
      {campaigns.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {showArchived
            ? "暂无营销目标。"
            : "暂无进行中的营销目标。勾选上方可查看已归档记录。"}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>名称</TableHead>
              <TableHead>客户</TableHead>
              <TableHead>推广方向</TableHead>
              <TableHead>周期</TableHead>
              <TableHead>产出</TableHead>
              <TableHead>优先级</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>更新时间</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((campaign) => (
              <TableRow key={campaign.id}>
                <TableCell className="font-medium">{campaign.name}</TableCell>
                <TableCell>{campaign.clientName}</TableCell>
                <TableCell className="max-w-xs truncate">
                  {campaign.direction}
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                  {formatPeriod(campaign.startDate, campaign.endDate)}
                </TableCell>
                <TableCell className="text-xs">
                  Q&A {campaign.qaCount ?? 0} · 新闻 {campaign.newsCount ?? 0}
                </TableCell>
                <TableCell>
                  {priorityLabels[campaign.priority ?? "medium"] ??
                    campaign.priority}
                </TableCell>
                <TableCell>
                  <Badge variant={campaignStatusVariant(campaign.status)}>
                    {campaignStatusLabels[campaign.status] ?? campaign.status}
                  </Badge>
                </TableCell>
                <TableCell>{formatDate(campaign.updatedAt)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/campaigns/${campaign.id}`}>查看详情</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}

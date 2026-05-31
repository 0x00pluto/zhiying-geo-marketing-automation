import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { campaigns, clients } from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { CampaignStatusActions } from "@/components/campaigns/campaign-status-actions";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { CampaignStatus } from "@/actions/campaigns";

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
    case "archived":
      return "outline" as const;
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

async function getCampaignDetail(id: string) {
  const session = await requireTenantSession();
  const tenantId = session.user.tenantId;

  const [row] = await db
    .select({
      id: campaigns.id,
      clientId: campaigns.clientId,
      clientName: clients.name,
      reportId: campaigns.reportId,
      name: campaigns.name,
      direction: campaigns.direction,
      startDate: campaigns.startDate,
      endDate: campaigns.endDate,
      priority: campaigns.priority,
      status: campaigns.status,
      createdAt: campaigns.createdAt,
      updatedAt: campaigns.updatedAt,
    })
    .from(campaigns)
    .innerJoin(clients, eq(campaigns.clientId, clients.id))
    .where(and(eq(campaigns.id, id), eq(campaigns.tenantId, tenantId)))
    .limit(1);

  return row ?? null;
}

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const campaign = await getCampaignDetail(id);

  if (!campaign) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {campaign.name}
            </h1>
            <Badge variant={campaignStatusVariant(campaign.status)}>
              {campaignStatusLabels[campaign.status] ?? campaign.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            客户：{campaign.clientName}
          </p>
          <p className="text-xs text-muted-foreground">
            创建 {formatDate(campaign.createdAt)} · 更新{" "}
            {formatDate(campaign.updatedAt)}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>状态操作</CardTitle>
          <CardDescription>推进营销目标的生命周期状态</CardDescription>
        </CardHeader>
        <CardContent>
          <CampaignStatusActions
            campaignId={campaign.id}
            status={campaign.status as CampaignStatus}
          />
        </CardContent>
      </Card>

      <Separator />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>推广方向</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {campaign.direction}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>基本信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">优先级</span>
              <span>
                {priorityLabels[campaign.priority ?? "medium"] ??
                  campaign.priority}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">开始日期</span>
              <span>{formatDate(campaign.startDate)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">结束日期</span>
              <span>{formatDate(campaign.endDate)}</span>
            </div>
            {campaign.reportId && (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">关联报告</span>
                <Link
                  href={`/reports/${campaign.reportId}`}
                  className="text-primary hover:underline"
                >
                  查看 GEO 报告
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="text-sm">
        <Link href="/campaigns" className="text-primary hover:underline">
          ← 返回营销目标列表
        </Link>
      </div>
    </div>
  );
}

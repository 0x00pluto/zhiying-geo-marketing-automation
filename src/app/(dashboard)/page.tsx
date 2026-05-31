import Link from "next/link";
import { Suspense } from "react";
import { eq, and, count, desc } from "drizzle-orm";
import {
  Target,
  PenLine,
  Coins,
  FileText,
  Users,
  Plus,
  ArrowRight,
} from "lucide-react";
import { db } from "@/db";
import { campaigns, contents, geoReports, clients } from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { listClients } from "@/actions/clients";
import { getBalance } from "@/lib/credits/service";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DashboardClientFilter } from "./dashboard-client-filter";

const reportStatusLabels: Record<string, string> = {
  pending: "待处理",
  processing: "生成中",
  completed: "已完成",
  failed: "失败",
};

function reportStatusVariant(status: string) {
  switch (status) {
    case "completed":
      return "default" as const;
    case "processing":
      return "secondary" as const;
    case "failed":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  const session = await requireTenantSession();
  const tenantId = session.user.tenantId;
  const { clientId } = await searchParams;
  const clientList = await listClients();

  const campaignConditions = [
    eq(campaigns.tenantId, tenantId),
    eq(campaigns.status, "active"),
  ];
  const contentConditions = [
    eq(contents.tenantId, tenantId),
    eq(contents.status, "draft"),
  ];
  const reportConditions = [eq(geoReports.tenantId, tenantId)];

  if (clientId) {
    campaignConditions.push(eq(campaigns.clientId, clientId));
    contentConditions.push(eq(contents.clientId, clientId));
    reportConditions.push(eq(geoReports.clientId, clientId));
  }

  const [[activeCampaignsRow], [draftContentsRow], balance, recentReports] =
    await Promise.all([
      db
        .select({ count: count() })
        .from(campaigns)
        .where(and(...campaignConditions)),
      db
        .select({ count: count() })
        .from(contents)
        .where(and(...contentConditions)),
      getBalance(tenantId),
      db
        .select({
          id: geoReports.id,
          status: geoReports.status,
          createdAt: geoReports.createdAt,
          clientName: clients.name,
        })
        .from(geoReports)
        .innerJoin(clients, eq(geoReports.clientId, clients.id))
        .where(and(...reportConditions))
        .orderBy(desc(geoReports.createdAt))
        .limit(5),
    ]);

  const selectedClient = clientList.find((c) => c.id === clientId);
  const quickActions = [
    { title: "新建客户", href: "/clients/new", icon: Users },
    { title: "GEO 报告", href: "/reports", icon: FileText },
    { title: "营销目标", href: "/campaigns", icon: Target },
    { title: "内容生产", href: "/contents", icon: PenLine },
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description={
          selectedClient
            ? `当前视图：${selectedClient.name}`
            : "查看租户营销自动化核心指标与快捷入口"
        }
        actions={
          <Suspense fallback={null}>
            <DashboardClientFilter
              clients={clientList.map((c) => ({ id: c.id, name: c.name }))}
              selectedClientId={clientId}
            />
          </Suspense>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="进行中营销目标"
          value={activeCampaignsRow?.count ?? 0}
          description={
            clientId ? "当前客户 active 目标" : "状态为 active 的目标"
          }
          icon={Target}
        />
        <StatCard
          title="草稿内容"
          value={draftContentsRow?.count ?? 0}
          description={clientId ? "当前客户草稿" : "待编辑或审核的内容"}
          icon={PenLine}
        />
        <StatCard
          title="积分余额"
          value={balance.toLocaleString()}
          description="租户共享积分池"
          icon={Coins}
        />
        <StatCard
          title="近期报告"
          value={recentReports.length}
          description={clientId ? "当前客户最近 5 条" : "最近 5 条 GEO 诊断"}
          icon={FileText}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/60 lg:col-span-2">
          <CardHeader>
            <CardTitle>最近 GEO 报告</CardTitle>
            <CardDescription>按创建时间倒序展示</CardDescription>
          </CardHeader>
          <CardContent>
            {recentReports.length === 0 ? (
              <p className="text-sm text-muted-foreground">暂无报告记录</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>客户</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>创建时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentReports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell>{report.clientName}</TableCell>
                      <TableCell>
                        <Badge variant={reportStatusVariant(report.status)}>
                          {reportStatusLabels[report.status] ?? report.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(report.createdAt).toLocaleString("zh-CN")}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/reports/${report.id}`}>查看</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader>
            <CardTitle>快捷操作</CardTitle>
            <CardDescription>常用业务流程入口</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {quickActions.map((action) => (
              <Button
                key={action.href}
                variant="outline"
                className="justify-between"
                asChild
              >
                <Link href={action.href}>
                  <span className="flex items-center gap-2">
                    <action.icon className="size-4" />
                    {action.title}
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </Link>
              </Button>
            ))}
            <Button className="mt-2" asChild>
              <Link href="/clients/new">
                <Plus className="size-4" />
                新建客户
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

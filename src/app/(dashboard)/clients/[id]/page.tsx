import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, and, desc } from "drizzle-orm";
import { ArrowLeft, FileText, Plus } from "lucide-react";
import { db } from "@/db";
import { clients, clientProfiles, geoReports } from "@/db/schema";
import { updateClientProfile, listClientAttachments } from "@/actions/clients";
import { requireTenantSession } from "@/lib/auth/session";
import { can, requirePermission, isReadOnly } from "@/lib/rbac/permissions";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ClientAttachmentsPanel } from "./client-attachments-panel";

const reportStatusLabels: Record<string, string> = {
  pending: "待处理",
  processing: "生成中",
  completed: "已完成",
  failed: "失败",
};

type PageProps = {
  params: Promise<{ id: string }>;
};

async function updateClientProfileAction(
  clientId: string,
  formData: FormData
) {
  "use server";

  await updateClientProfile({
    clientId,
    name: String(formData.get("name") ?? ""),
    industry: String(formData.get("industry") ?? ""),
    contactName: String(formData.get("contactName") ?? ""),
    contactEmail: String(formData.get("contactEmail") ?? ""),
    companyName: String(formData.get("companyName") ?? ""),
    products: String(formData.get("products") ?? ""),
    usp: String(formData.get("usp") ?? ""),
    resources: String(formData.get("resources") ?? ""),
    targetRegion: String(formData.get("targetRegion") ?? ""),
    website: String(formData.get("website") ?? ""),
  });
}

export default async function ClientDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await requireTenantSession();
  const readOnly = isReadOnly(session.user.roles);
  const canManage = can(session.user.roles, "client.manage") && !readOnly;
  const canViewReports = can(session.user.roles, "report.view");

  if (canManage) {
    requirePermission(session.user.roles, "client.manage");
  } else if (!canViewReports) {
    throw new Error("权限不足");
  }

  const [client] = await db
    .select()
    .from(clients)
    .where(
      and(eq(clients.id, id), eq(clients.tenantId, session.user.tenantId))
    )
    .limit(1);

  if (!client) {
    notFound();
  }

  const [profile] = await db
    .select()
    .from(clientProfiles)
    .where(
      and(
        eq(clientProfiles.clientId, id),
        eq(clientProfiles.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  const reports = canViewReports
    ? await db
        .select({
          id: geoReports.id,
          status: geoReports.status,
          version: geoReports.version,
          createdAt: geoReports.createdAt,
        })
        .from(geoReports)
        .where(
          and(
            eq(geoReports.clientId, id),
            eq(geoReports.tenantId, session.user.tenantId)
          )
        )
        .orderBy(desc(geoReports.createdAt))
    : [];

  const boundUpdateAction = updateClientProfileAction.bind(null, id);

  const attachments =
    can(session.user.roles, "client.manage") ||
    can(session.user.roles, "report.view")
      ? await listClientAttachments(id)
      : [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={client.name}
        description="客户档案与 GEO 报告入口"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/clients">
                <ArrowLeft className="size-4" />
                返回列表
              </Link>
            </Button>
            {canViewReports ? (
              <>
                <Button variant="outline" asChild>
                  <Link href={`/reports?clientId=${id}`}>
                    <FileText className="size-4" />
                    全部报告
                  </Link>
                </Button>
                <Button asChild>
                  <Link href={`/reports/new?clientId=${id}`}>
                    <Plus className="size-4" />
                    生成报告
                  </Link>
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/60 lg:col-span-2">
          <CardHeader>
            <CardTitle>企业档案</CardTitle>
            <CardDescription>
              {canManage
                ? "编辑后将用于 GEO 诊断与内容生成"
                : readOnly
                  ? "只读账号，不可编辑"
                  : "只读查看"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canManage ? (
              <form action={boundUpdateAction} className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">客户名称 *</Label>
                    <Input
                      id="name"
                      name="name"
                      required
                      defaultValue={client.name}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="companyName">企业名称 *</Label>
                    <Input
                      id="companyName"
                      name="companyName"
                      required
                      defaultValue={profile?.companyName ?? client.name}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="industry">行业</Label>
                    <Input
                      id="industry"
                      name="industry"
                      defaultValue={profile?.industry ?? client.industry ?? ""}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="targetRegion">目标区域</Label>
                    <Input
                      id="targetRegion"
                      name="targetRegion"
                      defaultValue={profile?.targetRegion ?? ""}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contactName">联系人</Label>
                    <Input
                      id="contactName"
                      name="contactName"
                      defaultValue={client.contactName ?? ""}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contactEmail">联系邮箱</Label>
                    <Input
                      id="contactEmail"
                      name="contactEmail"
                      type="email"
                      defaultValue={client.contactEmail ?? ""}
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="website">官网</Label>
                    <Input
                      id="website"
                      name="website"
                      type="url"
                      defaultValue={profile?.website ?? ""}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="products">产品/服务</Label>
                  <Textarea
                    id="products"
                    name="products"
                    rows={2}
                    defaultValue={profile?.products ?? ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="usp">核心卖点 (USP)</Label>
                  <Textarea
                    id="usp"
                    name="usp"
                    rows={2}
                    defaultValue={profile?.usp ?? ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="resources">可引用资源</Label>
                  <Textarea
                    id="resources"
                    name="resources"
                    rows={2}
                    defaultValue={profile?.resources ?? ""}
                  />
                </div>

                <div className="flex justify-end">
                  <Button type="submit">保存档案</Button>
                </div>
              </form>
            ) : (
              <dl className="grid gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <dt className="text-muted-foreground">企业名称</dt>
                  <dd className="mt-1 font-medium">
                    {profile?.companyName ?? client.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">行业</dt>
                  <dd className="mt-1 font-medium">
                    {profile?.industry ?? client.industry ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">目标区域</dt>
                  <dd className="mt-1 font-medium">
                    {profile?.targetRegion ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">官网</dt>
                  <dd className="mt-1 font-medium">{profile?.website ?? "—"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">产品/服务</dt>
                  <dd className="mt-1 font-medium whitespace-pre-wrap">
                    {profile?.products ?? "—"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">核心卖点</dt>
                  <dd className="mt-1 font-medium whitespace-pre-wrap">
                    {profile?.usp ?? "—"}
                  </dd>
                </div>
              </dl>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader>
            <CardTitle>客户概览</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">状态</span>
              <Badge variant="outline">{client.status}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">创建时间</span>
              <span>{new Date(client.createdAt).toLocaleDateString("zh-CN")}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">GEO 报告数</span>
              <span>{reports.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {(can(session.user.roles, "client.manage") ||
        can(session.user.roles, "report.view")) && (
        <ClientAttachmentsPanel clientId={id} attachments={attachments} />
      )}

      {canViewReports ? (
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle>GEO 报告</CardTitle>
            <CardDescription>该客户的历史诊断记录</CardDescription>
          </CardHeader>
          <CardContent>
            {reports.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-sm text-muted-foreground">暂无 GEO 报告</p>
                {canManage ? (
                  <Button asChild>
                    <Link href={`/reports/new?clientId=${id}`}>生成首份报告</Link>
                  </Button>
                ) : null}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>版本</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>创建时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell>v{report.version}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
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
      ) : null}
    </div>
  );
}

import Link from "next/link";
import { Plus } from "lucide-react";
import { listClients } from "@/actions/clients";
import { requireTenantSession } from "@/lib/auth/session";
import { can } from "@/lib/rbac/permissions";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const statusLabels: Record<string, string> = {
  active: "活跃",
  archived: "已归档",
};

export default async function ClientsPage() {
  const session = await requireTenantSession();
  const canManage = can(session.user.roles, "client.manage");
  const clientList = await listClients();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="管理租户下的客户档案与 GEO 业务入口"
        actions={
          canManage ? (
            <Button asChild>
              <Link href="/clients/new">
                <Plus className="size-4" />
                新建客户
              </Link>
            </Button>
          ) : null
        }
      />

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>客户列表</CardTitle>
          <CardDescription>共 {clientList.length} 个客户</CardDescription>
        </CardHeader>
        <CardContent>
          {clientList.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-sm text-muted-foreground">暂无客户，请先创建</p>
              {canManage ? (
                <Button asChild>
                  <Link href="/clients/new">新建客户</Link>
                </Button>
              ) : null}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>客户名称</TableHead>
                  <TableHead>企业名称</TableHead>
                  <TableHead>行业</TableHead>
                  <TableHead>联系人</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientList.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell className="font-medium">{client.name}</TableCell>
                    <TableCell>{client.companyName ?? "—"}</TableCell>
                    <TableCell>{client.industry ?? "—"}</TableCell>
                    <TableCell>
                      {client.contactName
                        ? `${client.contactName}${client.contactEmail ? ` · ${client.contactEmail}` : ""}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {statusLabels[client.status] ?? client.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(client.createdAt).toLocaleDateString("zh-CN")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/clients/${client.id}`}>详情</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

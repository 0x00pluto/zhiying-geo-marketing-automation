import Link from "next/link";
import { listStrategies, listCampaignsForStrategy, createStrategy } from "@/actions/strategies";
import { Button } from "@/components/ui/button";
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
import { PageHeader } from "@/components/shared/page-header";
import { StrategiesCreateForm } from "./strategies-create-form";

export default async function StrategiesPage() {
  const [strategies, campaigns] = await Promise.all([
    listStrategies(),
    listCampaignsForStrategy(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="用户画像、场景矩阵与模拟提问库，定稿后锁定供内容生产引用"
        actions={
          <StrategiesCreateForm
            campaigns={campaigns.map((c) => ({
              id: c.id,
              name: c.name ?? c.id,
              clientName: c.clientName ?? "",
              status: c.status ?? "",
            }))}
            createStrategy={createStrategy}
          />
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">策略列表</CardTitle>
          <CardDescription>共 {strategies.length} 条策略</CardDescription>
        </CardHeader>
        <CardContent>
          {strategies.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              暂无策略，请先关联营销目标并新建策略
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>营销目标</TableHead>
                  <TableHead>客户</TableHead>
                  <TableHead>版本</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>更新时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {strategies.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">
                      {s.campaignName ?? "—"}
                    </TableCell>
                    <TableCell>{s.clientName ?? "—"}</TableCell>
                    <TableCell>v{s.version}</TableCell>
                    <TableCell>
                      <Badge
                        variant={s.status === "locked" ? "default" : "secondary"}
                      >
                        {s.status === "locked" ? "已锁定" : "草稿"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(s.updatedAt).toLocaleString("zh-CN")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/strategies/${s.id}`}>编辑</Link>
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

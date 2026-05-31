import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getMonitorTask,
  listMonitorRecords,
} from "@/actions/monitoring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  MonitorRecordForm,
  GenerateReportButton,
  positionLabels,
} from "./monitor-detail-client";

function formatDate(value: string) {
  return new Date(value).toLocaleString("zh-CN");
}

export default async function MonitorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [task, records] = await Promise.all([
    getMonitorTask(id),
    listMonitorRecords(id),
  ]);

  if (!task) notFound();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description={task.question}
        actions={
          <Button variant="outline" asChild>
            <Link href="/monitoring">返回列表</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>客户</CardDescription>
            <CardTitle className="text-base">{task.clientName}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>平台</CardDescription>
            <CardTitle className="text-base">{task.platform}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>周期</CardDescription>
            <CardTitle className="text-base">
              {task.cycle === "daily" ? "每日" : task.cycle === "weekly" ? "每周" : "每月"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>记录数</CardDescription>
            <CardTitle className="text-base">{records.length} 条</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>监测记录</CardTitle>
              <CardDescription>历史手动录入与自动采集结果</CardDescription>
            </CardHeader>
            <CardContent>
              {records.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  暂无记录，请录入第一条监测结果
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>位置</TableHead>
                      <TableHead>备注</TableHead>
                      <TableHead>负面</TableHead>
                      <TableHead>记录时间</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <Badge variant="outline">
                            {positionLabels[r.position] ?? r.position}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {r.note ?? "—"}
                        </TableCell>
                        <TableCell>
                          {r.isNegative ? (
                            <Badge variant="destructive">负面</Badge>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDate(r.recordedAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>AI 汇总报告</CardTitle>
              <CardDescription>基于历史记录生成趋势分析与优化建议</CardDescription>
            </CardHeader>
            <CardContent>
              <GenerateReportButton
                taskId={id}
                clientName={task.clientName}
                platform={task.platform}
                question={task.question}
              />
            </CardContent>
          </Card>
        </div>

        <MonitorRecordForm taskId={id} />
      </div>
    </div>
  );
}

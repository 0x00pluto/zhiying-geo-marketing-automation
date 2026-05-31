import Link from "next/link";
import { listReports } from "@/actions/reports";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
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
import { ReportComparePanel } from "./report-compare-panel";

const reportStatusLabels: Record<string, string> = {
  pending: "待生成",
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

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("zh-CN");
}

export default async function ReportsPage() {
  const reports = await listReports();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="查看与管理客户的 AI 可见度诊断报告"
        actions={
          <div className="flex flex-wrap gap-2">
            <ReportComparePanel reports={reports} />
            <Button variant="outline" asChild>
              <Link href="/clients">前往客户工作区</Link>
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>报告列表</CardTitle>
          <CardDescription>
            共 {reports.length} 份报告，可在客户工作区触发生成
          </CardDescription>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              暂无报告。请先在客户工作区完善档案并生成 GEO 诊断报告。
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>客户</TableHead>
                  <TableHead>版本</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead>完成时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell>
                      <div className="font-medium">
                        {report.companyName ?? report.clientName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {report.clientName}
                      </div>
                    </TableCell>
                    <TableCell>v{report.version}</TableCell>
                    <TableCell>
                      <Badge variant={reportStatusVariant(report.status)}>
                        {reportStatusLabels[report.status] ?? report.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(report.createdAt)}</TableCell>
                    <TableCell>{formatDate(report.completedAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/reports/${report.id}`}>查看详情</Link>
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

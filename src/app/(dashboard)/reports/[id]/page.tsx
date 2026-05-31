import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { getReport } from "@/actions/reports";
import { ReportDetailActions } from "@/components/reports/report-detail-actions";
import { ReportJobPoller } from "@/components/reports/report-job-poller";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";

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

function buildMarkdown(report: NonNullable<Awaited<ReturnType<typeof getReport>>>) {
  const title = `${report.companyName ?? report.clientName} GEO 诊断报告`;
  return `# ${title}

> 版本 v${report.version} · 生成时间 ${formatDate(report.completedAt ?? report.createdAt)}

## AI 可见度摘要

${report.visibilitySummary ?? "暂无内容"}

## 竞品 / 同类提及

${report.competitorMentions ?? "暂无内容"}

## 信源分布

${report.sourceDistribution ?? "暂无内容"}

## 优化建议方向

${report.recommendations ?? "暂无内容"}
`;
}

const sections = [
  { key: "visibilitySummary", title: "AI 可见度摘要" },
  { key: "competitorMentions", title: "竞品 / 同类提及" },
  { key: "sourceDistribution", title: "信源分布" },
  { key: "recommendations", title: "优化建议方向" },
] as const;

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getReport(id);

  if (!report) {
    notFound();
  }

  const markdown = buildMarkdown(report);
  const isProcessing = report.status === "processing";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {report.companyName ?? report.clientName}
              </h1>
              <Badge variant={reportStatusVariant(report.status)}>
                {reportStatusLabels[report.status] ?? report.status}
              </Badge>
              <Badge variant="outline">v{report.version}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              客户：{report.clientName}
              {report.industry ? ` · ${report.industry}` : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              创建 {formatDate(report.createdAt)}
              {report.completedAt
                ? ` · 完成 ${formatDate(report.completedAt)}`
                : ""}
            </p>
          </div>
          <ReportDetailActions
            reportId={report.id}
            clientId={report.clientId}
            companyName={report.companyName ?? report.clientName}
            status={report.status}
            version={report.version}
            generatedAt={formatDate(report.completedAt ?? report.createdAt)}
            recommendations={report.recommendations}
            visibilitySummary={report.visibilitySummary}
            competitorMentions={report.competitorMentions}
            sourceDistribution={report.sourceDistribution}
            markdown={markdown}
          />
        </div>

        {isProcessing && report.jobId && (
          <ReportJobPoller jobId={report.jobId} />
        )}
      </div>

      <Separator />

      {report.status === "completed" ? (
        <div className="grid gap-4">
          {sections.map((section) => (
            <Collapsible key={section.key} defaultOpen>
              <Card>
                <CollapsibleTrigger className="flex w-full items-center justify-between px-6 py-4 text-left">
                  <CardTitle className="text-base">{section.title}</CardTitle>
                  <ChevronDown className="size-4 text-muted-foreground transition-transform [[data-state=open]_&]:rotate-180" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="pt-0">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                      {report[section.key] ?? "暂无内容"}
                    </p>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          ))}
        </div>
      ) : report.status === "failed" ? (
        <Card>
          <CardHeader>
            <CardTitle>报告生成失败</CardTitle>
            <CardDescription>
              请检查积分余额与客户档案信息后重新生成。
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>等待生成</CardTitle>
            <CardDescription>
              点击上方「生成 GEO 报告」开始 AI 诊断分析。
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      <div className="text-sm">
        <Link href="/reports" className="text-primary hover:underline">
          ← 返回报告列表
        </Link>
      </div>
    </div>
  );
}

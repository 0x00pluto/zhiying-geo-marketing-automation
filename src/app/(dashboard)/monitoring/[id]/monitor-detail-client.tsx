"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, FileBarChart } from "lucide-react";
import { toast } from "sonner";
import {
  recordMonitorResult,
  generateMonitorReport,
} from "@/actions/monitoring";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { MonitorReportDocument } from "@/lib/pdf/monitor-report-document";
import { downloadPdfDocument } from "@/lib/pdf/download-pdf";
import { useReadOnly } from "@/components/layout/read-only-context";

type ReportResult = {
  reportId: string;
  report: {
    summary: string;
    trend: string;
    recommendations: string[];
    generatedAt: string;
  };
};

export function MonitorRecordForm({ taskId }: { taskId: string }) {
  const router = useRouter();
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const [position, setPosition] = useState("top3");
  const [note, setNote] = useState("");
  const [isNegative, setIsNegative] = useState(false);
  const [negativeSeverity, setNegativeSeverity] = useState<
    "low" | "medium" | "high"
  >("medium");
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [screenshotName, setScreenshotName] = useState<string | null>(null);

  function handleScreenshotChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setScreenshotUrl(null);
      setScreenshotName(null);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("截图请小于 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setScreenshotUrl(reader.result as string);
      setScreenshotName(file.name);
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (readOnly) return;
    startTransition(async () => {
      try {
        await recordMonitorResult({
          taskId,
          position,
          note,
          isNegative,
          negativeSeverity: isNegative ? negativeSeverity : undefined,
          screenshotUrl: screenshotUrl ?? undefined,
        });
        toast.success(
          isNegative
            ? "监测记录已保存，已创建负面事件并通知管理员"
            : "监测记录已保存"
        );
        setNote("");
        setIsNegative(false);
        setScreenshotUrl(null);
        setScreenshotName(null);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>手动录入监测结果</CardTitle>
        <CardDescription>记录本次 AI 平台查询的品牌出现情况</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>出现位置</Label>
            <Select value={position} onValueChange={setPosition}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="top3">前 3 位</SelectItem>
                <SelectItem value="top5">前 5 位</SelectItem>
                <SelectItem value="appeared">有出现</SelectItem>
                <SelectItem value="not_appeared">未出现</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">备注</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="记录具体回答内容或补充说明"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="screenshot">监测截图（可选）</Label>
            <Input
              id="screenshot"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={readOnly}
              onChange={handleScreenshotChange}
            />
            {screenshotName && (
              <p className="text-xs text-muted-foreground">
                已选择：{screenshotName}
              </p>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={isNegative}
              disabled={readOnly}
              onCheckedChange={(v) => setIsNegative(v === true)}
            />
            标记为负面信息（将自动创建负面事件）
          </label>
          {isNegative && (
            <div className="space-y-2">
              <Label>负面严重等级</Label>
              <Select
                value={negativeSeverity}
                onValueChange={(v) =>
                  setNegativeSeverity(v as "low" | "medium" | "high")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">低</SelectItem>
                  <SelectItem value="medium">中</SelectItem>
                  <SelectItem value="high">高（触发站内通知与 Webhook 模拟推送）</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <Button type="submit" disabled={pending || readOnly}>
            {pending ? "保存中..." : "保存记录"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function GenerateReportButton({
  taskId,
  clientName,
  platform,
  question,
}: {
  taskId: string;
  clientName: string;
  platform: string;
  question: string;
}) {
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const [exportingPdf, startExportPdf] = useTransition();
  const [report, setReport] = useState<ReportResult | null>(null);

  function handleGenerate() {
    if (readOnly) return;
    startTransition(async () => {
      try {
        const result = await generateMonitorReport(taskId);
        setReport(result);
        toast.success("监测报告已生成");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "生成失败");
      }
    });
  }

  function handleExportPdf() {
    if (!report) return;
    startExportPdf(async () => {
      try {
        const generatedAt = new Date(report.report.generatedAt).toLocaleString(
          "zh-CN"
        );
        await downloadPdfDocument(
          <MonitorReportDocument
            clientName={clientName}
            platform={platform}
            question={question}
            generatedAt={generatedAt}
            summary={report.report.summary}
            trend={report.report.trend}
            recommendations={report.report.recommendations}
          />,
          `${clientName}-监测报告.pdf`
        );
        toast.success("PDF 已导出");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "PDF 导出失败");
      }
    });
  }

  return (
    <div className="space-y-4">
      <Button onClick={handleGenerate} disabled={pending || readOnly}>
        <FileBarChart className="size-4" />
        {pending ? "生成中..." : "生成 AI 汇总报告（消耗积分）"}
      </Button>
      {report && (
        <>
          <Alert>
            <AlertTitle>监测汇总报告</AlertTitle>
            <AlertDescription className="space-y-2 mt-2">
              <p>{report.report.summary}</p>
              <p className="text-sm">{report.report.trend}</p>
              <ul className="text-sm list-disc pl-4">
                {report.report.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
          <Button
            variant="outline"
            onClick={handleExportPdf}
            disabled={exportingPdf}
          >
            <Download className="size-4" />
            {exportingPdf ? "导出中..." : "导出 PDF"}
          </Button>
        </>
      )}
    </div>
  );
}

export const positionLabels: Record<string, string> = {
  top3: "前 3 位",
  top5: "前 5 位",
  appeared: "有出现",
  not_appeared: "未出现",
};

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Download, Loader2, Sparkles, Target } from "lucide-react";
import { toast } from "sonner";
import { generateReport } from "@/actions/reports";
import { createCampaign } from "@/actions/campaigns";
import { Button } from "@/components/ui/button";
import { GeoReportDocument } from "@/lib/pdf/geo-report-document";
import { downloadPdfDocument } from "@/lib/pdf/download-pdf";
import { useCreditConfirm } from "@/components/credits/use-credit-confirm";
import { showCreditErrorToast } from "@/components/credits/credit-insufficient-alert";
import { useReadOnly } from "@/components/layout/read-only-context";

type ReportDetailActionsProps = {
  reportId: string;
  clientId: string;
  companyName: string;
  status: string;
  version: number;
  generatedAt: string;
  recommendations?: string | null;
  visibilitySummary?: string | null;
  competitorMentions?: string | null;
  sourceDistribution?: string | null;
  markdown: string;
};

export function ReportDetailActions({
  reportId,
  clientId,
  companyName,
  status,
  version,
  generatedAt,
  recommendations,
  visibilitySummary,
  competitorMentions,
  sourceDistribution,
  markdown,
}: ReportDetailActionsProps) {
  const router = useRouter();
  const readOnly = useReadOnly();
  const { confirmCreditAction, creditDialog } = useCreditConfirm();
  const [generating, startGenerate] = useTransition();
  const [creatingCampaign, startCreateCampaign] = useTransition();
  const [exportingPdf, startExportPdf] = useTransition();

  const canGenerate = status === "pending" || status === "failed" || status === "completed";
  const canExport = status === "completed";
  const canCreateCampaign = status === "completed";

  function handleExportPdf() {
    startExportPdf(async () => {
      try {
        await downloadPdfDocument(
          <GeoReportDocument
            companyName={companyName}
            version={version}
            generatedAt={generatedAt}
            visibilitySummary={visibilitySummary}
            competitorMentions={competitorMentions}
            sourceDistribution={sourceDistribution}
            recommendations={recommendations}
          />,
          `${companyName}-GEO报告-v${version}.pdf`
        );
        toast.success("PDF 已导出");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "PDF 导出失败");
      }
    });
  }

  function handleExportMarkdown() {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${companyName}-GEO报告-v${reportId.slice(0, 8)}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Markdown 已导出");
  }

  function handleGenerate() {
    confirmCreditAction({
      operation: "geo_report",
      label: "重新生成 GEO 诊断报告",
      run: async () => {
        startGenerate(async () => {
          try {
            const result = await generateReport(clientId);
            toast.success("已开始生成 GEO 报告");
            router.push(`/reports/${result.reportId}`);
            router.refresh();
          } catch (e) {
            showCreditErrorToast(e, toast);
          }
        });
      },
    });
  }

  function handleCreateCampaign() {
    startCreateCampaign(async () => {
      try {
        const direction =
          recommendations?.split("\n")[0]?.slice(0, 120) ||
          `${companyName} GEO 推广`;
        const result = await createCampaign({
          clientId,
          reportId,
          name: `${companyName} 营销目标`,
          direction,
        });
        toast.success("营销目标已创建");
        router.push(`/campaigns/${result.id}`);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "创建失败");
      }
    });
  }

  return (
    <>
      {creditDialog}
      <div className="flex flex-wrap items-center gap-2">
      {canGenerate && !readOnly && (
        <Button onClick={handleGenerate} disabled={generating}>
          {generating ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Sparkles />
          )}
          {status === "completed" ? "重新生成" : "生成 GEO 报告"}
        </Button>
      )}
      {canExport && !readOnly && (
        <>
          <Button variant="outline" onClick={handleExportMarkdown}>
            <Download />
            导出 Markdown
          </Button>
          <Button
            variant="outline"
            onClick={handleExportPdf}
            disabled={exportingPdf}
          >
            {exportingPdf ? <Loader2 className="animate-spin" /> : <Download />}
            导出 PDF
          </Button>
        </>
      )}
      {canCreateCampaign && !readOnly && (
        <Button
          variant="secondary"
          onClick={handleCreateCampaign}
          disabled={creatingCampaign}
        >
          {creatingCampaign ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Target />
          )}
          创建营销目标
        </Button>
      )}
      <Button variant="ghost" asChild>
        <Link href="/campaigns">查看营销目标</Link>
      </Button>
    </div>
    </>
  );
}

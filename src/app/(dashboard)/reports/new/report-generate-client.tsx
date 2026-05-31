"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { generateReport } from "@/actions/reports";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useCreditConfirm } from "@/components/credits/use-credit-confirm";
import { showCreditErrorToast } from "@/components/credits/credit-insufficient-alert";
import { useReadOnly } from "@/components/layout/read-only-context";

type ReportGenerateClientProps = {
  clientId: string;
  companyName: string;
  hasProfile: boolean;
  backHref: string;
};

export function ReportGenerateClient({
  clientId,
  companyName,
  hasProfile,
  backHref,
}: ReportGenerateClientProps) {
  const router = useRouter();
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const { confirmCreditAction, creditDialog } = useCreditConfirm();

  function handleGenerate() {
    confirmCreditAction({
      operation: "geo_report",
      label: `为「${companyName}」生成 GEO 诊断报告`,
      run: async () => {
        startTransition(async () => {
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

  return (
    <>
      {creditDialog}
      <Card>
        <CardHeader>
          <CardTitle>确认生成</CardTitle>
          <CardDescription>
            将基于客户建档信息生成 AI 可见度诊断报告，并在后台异步处理。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!hasProfile && (
            <p className="text-sm text-destructive">
              请先完善客户档案后再生成报告。
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={handleGenerate}
              disabled={pending || readOnly || !hasProfile}
            >
              <Sparkles className="size-4" />
              {pending ? "提交中..." : "生成 GEO 报告"}
            </Button>
            <Button variant="outline" asChild>
              <Link href={backHref}>返回客户详情</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

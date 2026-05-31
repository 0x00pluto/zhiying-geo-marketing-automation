"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type JobState = {
  status: string;
  progress: number;
  error?: string | null;
};

export function ReportJobPoller({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [job, setJob] = useState<JobState>({ status: "processing", progress: 0 });

  useEffect(() => {
    let active = true;

    async function poll() {
      try {
        const res = await fetch(`/api/jobs/${jobId}`);
        if (!res.ok) return;
        const data = (await res.json()) as JobState;
        if (!active) return;

        setJob(data);

        if (data.status === "completed" || data.status === "failed") {
          router.refresh();
        }
      } catch {
        // 轮询失败时静默重试
      }
    }

    poll();
    const interval = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [jobId, router]);

  if (job.status === "failed") {
    return (
      <Alert variant="destructive">
        <AlertTitle>报告生成失败</AlertTitle>
        <AlertDescription>{job.error ?? "未知错误，请稍后重试"}</AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert>
      <Loader2 className="size-4 animate-spin" />
      <AlertTitle>正在生成 GEO 报告</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>AI 正在分析客户可见度与信源分布，请稍候…</p>
        <div className="space-y-1">
          <Progress value={job.progress} />
          <p className="text-xs text-muted-foreground">{job.progress}%</p>
        </div>
      </AlertDescription>
    </Alert>
  );
}

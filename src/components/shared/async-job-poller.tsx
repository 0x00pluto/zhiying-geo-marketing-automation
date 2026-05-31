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
  output?: { contentIds?: string[] } | null;
};

export function AsyncJobPoller({
  jobId,
  title,
  description,
}: {
  jobId: string;
  title: string;
  description: string;
}) {
  const router = useRouter();
  const [job, setJob] = useState<JobState>({ status: "processing", progress: 0 });

  useEffect(() => {
    let active = true;

    async function poll() {
      try {
        const res = await fetch(`/api/jobs/${jobId}`);
        if (!res.ok) return;
        const data = (await res.json()) as JobState & {
          output?: string;
        };
        if (!active) return;

        let parsedOutput: JobState["output"] = null;
        if (typeof data.output === "string") {
          try {
            parsedOutput = JSON.parse(data.output) as JobState["output"];
          } catch {
            parsedOutput = null;
          }
        } else if (data.output && typeof data.output === "object") {
          parsedOutput = data.output as JobState["output"];
        }

        setJob({
          status: data.status,
          progress: data.progress,
          error: data.error,
          output: parsedOutput,
        });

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
        <AlertTitle>{title}失败</AlertTitle>
        <AlertDescription>{job.error ?? "未知错误，请稍后重试"}</AlertDescription>
      </Alert>
    );
  }

  if (job.status === "completed") {
    const count = job.output?.contentIds?.length;
    return (
      <Alert>
        <AlertTitle>{title}完成</AlertTitle>
        <AlertDescription>
          {count ? `已生成 ${count} 条内容，请在列表中查看。` : "任务已完成。"}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert>
      <Loader2 className="size-4 animate-spin" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{description}</p>
        <div className="space-y-1">
          <Progress value={job.progress} />
          <p className="text-xs text-muted-foreground">{job.progress}%</p>
        </div>
      </AlertDescription>
    </Alert>
  );
}

"use client";

import { useState, useTransition } from "react";
import { GitCompare } from "lucide-react";
import { toast } from "sonner";
import { compareReports } from "@/actions/reports";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

type ReportOption = {
  id: string;
  clientName: string;
  companyName: string | null;
  version: number;
  status: string;
};

export function ReportComparePanel({
  reports,
}: {
  reports: ReportOption[];
}) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof compareReports>
  > | null>(null);

  const completed = reports.filter((r) => r.status === "completed");
  const byClient = completed.reduce<Record<string, ReportOption[]>>(
    (acc, r) => {
      const key = r.clientName;
      acc[key] = acc[key] ?? [];
      acc[key].push(r);
      return acc;
    },
    {}
  );
  const comparableClients = Object.entries(byClient).filter(
    ([, list]) => list.length >= 2
  );

  if (comparableClients.length === 0) return null;

  function handleCompare() {
    if (!leftId || !rightId || leftId === rightId) {
      toast.error("请选择两份不同的报告");
      return;
    }
    startTransition(async () => {
      try {
        const data = await compareReports(leftId, rightId);
        setResult(data);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "对比失败");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <GitCompare className="size-4" />
          报告版本对比
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>GEO 报告版本对比</DialogTitle>
          <DialogDescription>
            选择同一客户的两份已完成报告，高亮关键指标变化
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>基准报告（较早）</Label>
            <Select value={leftId} onValueChange={setLeftId}>
              <SelectTrigger>
                <SelectValue placeholder="选择报告" />
              </SelectTrigger>
              <SelectContent>
                {completed.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.companyName ?? r.clientName} · v{r.version}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>对比报告（较新）</Label>
            <Select value={rightId} onValueChange={setRightId}>
              <SelectTrigger>
                <SelectValue placeholder="选择报告" />
              </SelectTrigger>
              <SelectContent>
                {completed.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.companyName ?? r.clientName} · v{r.version}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button onClick={handleCompare} disabled={pending}>
          {pending ? "对比中..." : "开始对比"}
        </Button>
        {result && (
          <div className="space-y-4 border-t pt-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">{result.clientName}</span>
              <Badge variant="outline">
                v{result.left.version} → v{result.right.version}
              </Badge>
              <span className="text-muted-foreground">
                {result.changedCount} 处变化
              </span>
            </div>
            {result.sections.map((section) => (
              <div key={section.key} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium">{section.title}</h4>
                  {section.changed ? (
                    <Badge>有变化</Badge>
                  ) : (
                    <Badge variant="secondary">无变化</Badge>
                  )}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-md bg-muted/40 p-2 text-xs whitespace-pre-wrap">
                    <p className="mb-1 font-medium text-muted-foreground">
                      v{result.left.version}
                    </p>
                    {section.left ?? "—"}
                  </div>
                  <div className="rounded-md bg-muted/40 p-2 text-xs whitespace-pre-wrap">
                    <p className="mb-1 font-medium text-muted-foreground">
                      v{result.right.version}
                    </p>
                    {section.right ?? "—"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

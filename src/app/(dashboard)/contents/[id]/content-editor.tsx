"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, History, CheckCircle2, Circle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { updateContent, saveContentVersion, submitForReview, approveContent, rejectContent } from "@/actions/contents";

type VersionRow = {
  id: string;
  version: number;
  title: string;
  createdAt: string;
  createdBy: string | null;
};

type Props = {
  contentId: string;
  type: string;
  title: string;
  body: string;
  status: string;
  version: number;
  structureCheck: Record<string, boolean> | null;
  versions: VersionRow[];
  canReview?: boolean;
};

const STATUS_OPTIONS = [
  { value: "draft", label: "草稿" },
  { value: "review", label: "审核中" },
  { value: "approved", label: "已通过" },
  { value: "exported", label: "已导出" },
];

const TYPE_LABEL: Record<string, string> = {
  qa: "Q&A",
  news: "新闻稿",
};

export function ContentEditor({
  contentId,
  type,
  title: initialTitle,
  body: initialBody,
  status: initialStatus,
  version,
  structureCheck,
  versions,
  canReview = false,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [status, setStatus] = useState(initialStatus);

  function handleSave() {
    startTransition(async () => {
      try {
        await updateContent({ id: contentId, title, body, status });
        toast.success("内容已保存");
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "保存失败");
      }
    });
  }

  function handleVersion() {
    startTransition(async () => {
      try {
        const res = await saveContentVersion(contentId);
        toast.success(`已保存版本 v${res.version}`);
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "版本保存失败");
      }
    });
  }

  const checkItems = structureCheck ? Object.entries(structureCheck) : [];

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="flex-1 space-y-4 min-w-0">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-semibold tracking-tight">内容编辑</h1>
            <Badge variant="outline">{TYPE_LABEL[type] ?? type}</Badge>
            <Badge variant="secondary">v{version}</Badge>
          </div>
          <div className="flex gap-2 flex-wrap">
            {status === "draft" && (
              <Button
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await submitForReview(contentId);
                    toast.success("已提交审核");
                    router.refresh();
                  })
                }
              >
                提交审核
              </Button>
            )}
            {canReview && status === "review" && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await rejectContent(contentId);
                      toast.success("已驳回");
                      router.refresh();
                    })
                  }
                >
                  驳回
                </Button>
                <Button
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await approveContent(contentId);
                      toast.success("审核通过");
                      router.refresh();
                    })
                  }
                >
                  通过
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={handleVersion} disabled={pending}>
              <History className="size-4" />
              保存新版本
            </Button>
            <Button size="sm" onClick={handleSave} disabled={pending}>
              <Save className="size-4" />
              {pending ? "保存中..." : "保存"}
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">标题</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">状态</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="body">正文（Markdown）</Label>
              <Textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={18}
                className="font-mono text-sm"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <aside className="w-full lg:w-80 shrink-0 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">结构校验</CardTitle>
            <CardDescription>GEO 内容结构要点覆盖情况</CardDescription>
          </CardHeader>
          <CardContent>
            {checkItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">暂无校验数据</p>
            ) : (
              <ul className="space-y-2">
                {checkItems.map(([key, ok]) => (
                  <li key={key} className="flex items-center gap-2 text-sm">
                    {ok ? (
                      <CheckCircle2 className="size-4 text-emerald-600" />
                    ) : (
                      <Circle className="size-4 text-muted-foreground" />
                    )}
                    <span>{key}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">版本历史</CardTitle>
            <CardDescription>共 {versions.length} 个版本</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[280px] px-4 pb-4">
              {versions.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">暂无历史版本</p>
              ) : (
                <ul className="space-y-3">
                  {versions.map((v, i) => (
                    <li key={v.id}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">v{v.version}</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(v.createdAt).toLocaleString("zh-CN")}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {v.title}
                      </p>
                      {i < versions.length - 1 && (
                        <Separator className="mt-3" />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

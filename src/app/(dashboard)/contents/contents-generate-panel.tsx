"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Newspaper } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  generateQA,
  createNews,
  listQuestionsForStrategy,
} from "@/actions/contents";
import { useCreditConfirm } from "@/components/credits/use-credit-confirm";
import { showCreditErrorToast } from "@/components/credits/credit-insufficient-alert";
import { useReadOnly } from "@/components/layout/read-only-context";
import { AsyncJobPoller } from "@/components/shared/async-job-poller";

type CampaignOption = { id: string; name: string; clientId: string };
type StrategyOption = { id: string; label: string };

type Props = {
  campaigns: CampaignOption[];
  lockedStrategies: StrategyOption[];
};

export function ContentsGeneratePanel({
  campaigns,
  lockedStrategies,
}: Props) {
  const router = useRouter();
  const readOnly = useReadOnly();
  const { confirmCreditAction, creditDialog } = useCreditConfirm();
  const [pending, startTransition] = useTransition();
  const [strategyId, setStrategyId] = useState("");
  const [questions, setQuestions] = useState<
    Array<{ id: string; question: string; scenario: string }>
  >([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [newsCampaignId, setNewsCampaignId] = useState("");
  const [newsTopic, setNewsTopic] = useState("");
  const [batchJobId, setBatchJobId] = useState<string | null>(null);

  async function loadQuestions(sid: string) {
    if (!sid) {
      setQuestions([]);
      return;
    }
    try {
      const rows = await listQuestionsForStrategy(sid);
      setQuestions(
        rows.map((q) => ({
          id: q.id,
          question: q.question,
          scenario: q.scenario,
        }))
      );
      setSelectedIds(new Set());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "加载提问失败");
    }
  }

  function handleStrategyChange(sid: string) {
    setStrategyId(sid);
    void loadQuestions(sid);
  }

  function toggleQuestion(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleBatchQA() {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) {
      toast.error("请勾选至少一条模拟提问");
      return;
    }

    const operation = ids.length === 1 ? "qa_single" : "qa_batch";
    confirmCreditAction({
      operation,
      quantity: ids.length,
      label: `批量生成 ${ids.length} 条 Q&A 内容`,
      run: async () => {
        startTransition(async () => {
          try {
            const res = await generateQA({
              mode: ids.length === 1 ? "single" : "batch",
              questionIds: ids,
              strategyId,
            });
            if (res.jobId) {
              setBatchJobId(res.jobId);
              toast.success("已提交后台批量生成任务");
              return;
            }
            toast.success(`已生成 ${res.contentIds.length} 条内容`);
            if (res.contentIds.length === 1) {
              router.push(`/contents/${res.contentIds[0]}`);
            } else {
              router.refresh();
            }
          } catch (e) {
            showCreditErrorToast(e, toast);
          }
        });
      },
    });
  }

  function handleNews() {
    if (!newsCampaignId || !newsTopic.trim()) {
      toast.error("请选择营销目标并填写主题");
      return;
    }
    confirmCreditAction({
      operation: "news_article",
      label: "生成新闻稿",
      run: async () => {
        startTransition(async () => {
          try {
            const res = await createNews({
              campaignId: newsCampaignId,
              topic: newsTopic.trim(),
              strategyId: strategyId || undefined,
            });
            toast.success("新闻稿已生成");
            router.push(`/contents/${res.contentId}`);
          } catch (e) {
            showCreditErrorToast(e, toast);
          }
        });
      },
    });
  }

  if (readOnly) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          只读账号无法使用 AI 内容生成功能。
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {creditDialog}
      {batchJobId && (
        <AsyncJobPoller
          jobId={batchJobId}
          title="Q&A 批量生成"
          description="内容正在后台生成，完成后可在下方列表查看。"
        />
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="size-4" />
              AI 生成 Q&A
            </CardTitle>
            <CardDescription>
              从已锁定策略的模拟提问库批量生成（按条扣积分，多条时后台异步处理）
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>发布策略</Label>
              <Select value={strategyId} onValueChange={handleStrategyChange}>
                <SelectTrigger>
                  <SelectValue placeholder="选择策略" />
                </SelectTrigger>
                <SelectContent>
                  {lockedStrategies.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {questions.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto rounded-md border p-2">
                {questions.map((q) => (
                  <label
                    key={q.id}
                    className="flex items-start gap-2 text-sm cursor-pointer"
                  >
                    <Checkbox
                      checked={selectedIds.has(q.id)}
                      onCheckedChange={() => toggleQuestion(q.id)}
                    />
                    <span>
                      <span className="text-muted-foreground">[{q.scenario}]</span>{" "}
                      {q.question}
                    </span>
                  </label>
                ))}
              </div>
            )}
            <Button
              onClick={handleBatchQA}
              disabled={pending || selectedIds.size === 0}
              className="w-full"
            >
              {pending ? "提交中..." : `生成 Q&A（${selectedIds.size} 条）`}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Newspaper className="size-4" />
              AI 生成新闻稿
            </CardTitle>
            <CardDescription>按主题生成通稿草稿</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>营销目标</Label>
              <Select value={newsCampaignId} onValueChange={setNewsCampaignId}>
                <SelectTrigger>
                  <SelectValue placeholder="选择营销目标" />
                </SelectTrigger>
                <SelectContent>
                  {campaigns.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>主题</Label>
              <Input
                placeholder="例如：智慧医疗创新实践"
                value={newsTopic}
                onChange={(e) => setNewsTopic(e.target.value)}
              />
            </div>
            <Button
              onClick={handleNews}
              disabled={pending}
              className="w-full"
              variant="secondary"
            >
              {pending ? "生成中..." : "生成新闻稿"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

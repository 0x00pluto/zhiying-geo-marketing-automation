"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Lock,
  Download,
  MessageSquarePlus,
  Copy,
} from "lucide-react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  generateStrategyDraft,
  generateQuestions,
  updateQuestion,
  lockStrategy,
  copyStrategyAsNewVersion,
  exportStrategyMarkdown,
} from "@/actions/strategies";
import { useCreditConfirm } from "@/components/credits/use-credit-confirm";
import { showCreditErrorToast } from "@/components/credits/credit-insufficient-alert";
import { useReadOnly } from "@/components/layout/read-only-context";

type ScenarioRow = { scenario: string; painPoint: string };

type QuestionRow = {
  id: string;
  scenario: string;
  platform: string;
  question: string;
  answerPoints: string | null;
};

type Props = {
  strategyId: string;
  status: string;
  persona: Record<string, string> | null;
  scenarioMatrix: ScenarioRow[];
  questions: QuestionRow[];
  campaignName: string;
  clientName: string;
};

const PLATFORMS = ["豆包", "Kimi", "元宝", "通义", "文心"];

export function StrategyEditor({
  strategyId,
  status,
  persona,
  scenarioMatrix,
  questions: initialQuestions,
  campaignName,
  clientName,
}: Props) {
  const router = useRouter();
  const readOnly = useReadOnly();
  const { confirmCreditAction, creditDialog } = useCreditConfirm();
  const [pending, startTransition] = useTransition();
  const [questions, setQuestions] = useState(initialQuestions);
  const [genScenario, setGenScenario] = useState(
    scenarioMatrix[0]?.scenario ?? ""
  );
  const [genPlatform, setGenPlatform] = useState(PLATFORMS[0]);
  const [genCount, setGenCount] = useState("5");
  const locked = status === "locked";
  const editingDisabled = locked || readOnly;

  function run<T>(fn: () => Promise<T>, success: string, refresh = true) {
    startTransition(async () => {
      try {
        await fn();
        toast.success(success);
        if (refresh) router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "操作失败");
      }
    });
  }

  function handleDraft() {
    void confirmCreditAction({
      operation: "strategy_draft",
      label: "AI 生成策略初稿",
      run: async () => {
        try {
          await generateStrategyDraft(strategyId);
          toast.success("策略初稿已生成");
          router.refresh();
        } catch (e) {
          showCreditErrorToast(e, toast);
          throw e;
        }
      },
    });
  }

  function handleQuestions() {
    const count = parseInt(genCount, 10);
    if (Number.isNaN(count) || count < 1) {
      toast.error("请输入有效数量");
      return;
    }
    if (!genScenario) {
      toast.error("请选择或填写场景");
      return;
    }
    const batches = Math.max(1, Math.ceil(count / 10));
    void confirmCreditAction({
      operation: "simulated_questions",
      quantity: batches,
      label: `AI 生成 ${count} 条模拟提问`,
      run: async () => {
        try {
          await generateQuestions({
            strategyId,
            scenario: genScenario,
            platform: genPlatform,
            count,
          });
          toast.success(`已生成 ${count} 条模拟提问`);
          router.refresh();
        } catch (e) {
          showCreditErrorToast(e, toast);
          throw e;
        }
      },
    });
  }

  function handleLock() {
    if (!confirm("锁定后不可再编辑，确定定稿吗？")) return;
    run(() => lockStrategy(strategyId), "策略已锁定");
  }

  function handleCopyNewVersion() {
    startTransition(async () => {
      try {
        const result = await copyStrategyAsNewVersion(strategyId);
        toast.success("已复制为新版本策略");
        router.push(`/strategies/${result.id}`);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "复制失败");
      }
    });
  }

  async function handleExport() {
    try {
      const md = await exportStrategyMarkdown(strategyId);
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `策略-${campaignName}.md`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Markdown 已导出");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "导出失败");
    }
  }

  function saveQuestion(q: QuestionRow) {
    run(
      () =>
        updateQuestion({
          id: q.id,
          question: q.question,
          answerPoints: q.answerPoints ?? undefined,
          scenario: q.scenario,
          platform: q.platform,
        }),
      "提问已保存",
      false
    );
  }

  function updateLocalQuestion(
    id: string,
    field: keyof QuestionRow,
    value: string
  ) {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, [field]: value } : q))
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-semibold tracking-tight">
              {campaignName}
            </h1>
            <Badge variant={locked ? "default" : "secondary"}>
              {locked ? "已锁定" : "草稿"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            客户：{clientName}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={pending}
          >
            <Download className="size-4" />
            导出 Markdown
          </Button>
          {!locked && !readOnly && (
            <>
              <Button
                size="sm"
                onClick={handleDraft}
                disabled={pending}
              >
                <Sparkles className="size-4" />
                AI 生成策略初稿
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleLock}
                disabled={pending}
              >
                <Lock className="size-4" />
                锁定定稿
              </Button>
            </>
          )}
          {locked && !readOnly && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyNewVersion}
              disabled={pending}
            >
              <Copy className="size-4" />
              复制为新版本
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">用户画像</CardTitle>
          <CardDescription>JSON 结构化展示，由 AI 初稿或人工维护</CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="rounded-lg bg-muted/60 p-4 text-sm overflow-auto max-h-64 font-mono">
            {persona
              ? JSON.stringify(persona, null, 2)
              : "尚未生成，请点击「AI 生成策略初稿」"}
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">场景矩阵</CardTitle>
          <CardDescription>场景与痛点对照表</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>场景</TableHead>
                <TableHead>痛点</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scenarioMatrix.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} className="text-muted-foreground">
                    暂无场景数据
                  </TableCell>
                </TableRow>
              ) : (
                scenarioMatrix.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell>{row.scenario}</TableCell>
                    <TableCell>{row.painPoint}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">模拟提问库</CardTitle>
            <CardDescription>共 {questions.length} 条</CardDescription>
          </div>
          {!locked && !readOnly && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1">
                <Label className="text-xs">场景</Label>
                <Select value={genScenario} onValueChange={setGenScenario}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="场景" />
                  </SelectTrigger>
                  <SelectContent>
                    {scenarioMatrix.map((s) => (
                      <SelectItem key={s.scenario} value={s.scenario}>
                        {s.scenario}
                      </SelectItem>
                    ))}
                    <SelectItem value="通用咨询">通用咨询</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">平台</Label>
                <Select value={genPlatform} onValueChange={setGenPlatform}>
                  <SelectTrigger className="w-[100px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">数量</Label>
                <Input
                  className="w-16"
                  value={genCount}
                  onChange={(e) => setGenCount(e.target.value)}
                />
              </div>
              <Button size="sm" onClick={handleQuestions} disabled={pending}>
                <MessageSquarePlus className="size-4" />
                AI 生成提问
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[90px]">场景</TableHead>
                <TableHead className="w-[80px]">平台</TableHead>
                <TableHead>提问</TableHead>
                <TableHead>回答要点</TableHead>
                {!locked && !readOnly && <TableHead className="w-[80px]">操作</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {questions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={editingDisabled ? 4 : 5}
                    className="text-muted-foreground"
                  >
                    暂无模拟提问
                  </TableCell>
                </TableRow>
              ) : (
                questions.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell>
                      {editingDisabled ? (
                        q.scenario
                      ) : (
                        <Input
                          value={q.scenario}
                          onChange={(e) =>
                            updateLocalQuestion(q.id, "scenario", e.target.value)
                          }
                          className="h-8"
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      {editingDisabled ? (
                        q.platform
                      ) : (
                        <Input
                          value={q.platform}
                          onChange={(e) =>
                            updateLocalQuestion(q.id, "platform", e.target.value)
                          }
                          className="h-8"
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      {editingDisabled ? (
                        q.question
                      ) : (
                        <Textarea
                          value={q.question}
                          onChange={(e) =>
                            updateLocalQuestion(q.id, "question", e.target.value)
                          }
                          rows={2}
                          className="min-h-8"
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      {editingDisabled ? (
                        q.answerPoints ?? "—"
                      ) : (
                        <Textarea
                          value={q.answerPoints ?? ""}
                          onChange={(e) =>
                            updateLocalQuestion(
                              q.id,
                              "answerPoints",
                              e.target.value
                            )
                          }
                          rows={2}
                          className="min-h-8"
                        />
                      )}
                    </TableCell>
                    {!locked && !readOnly && (
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => saveQuestion(q)}
                          disabled={pending}
                        >
                          保存
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {creditDialog}
    </div>
  );
}

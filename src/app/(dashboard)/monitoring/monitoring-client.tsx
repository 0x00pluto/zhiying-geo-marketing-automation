"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import {
  createMonitorTask,
  listStrategyQuestionsForClient,
} from "@/actions/monitoring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useReadOnly } from "@/components/layout/read-only-context";

type ClientOption = { id: string; name: string };

type StrategyQuestion = {
  id: string;
  question: string;
  platform: string;
  scenario: string;
  strategyVersion: number;
};

export function MonitoringCreateForm({ clients }: { clients: ClientOption[] }) {
  const router = useRouter();
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [questionMode, setQuestionMode] = useState<"strategy" | "manual">(
    "strategy"
  );
  const [questionId, setQuestionId] = useState("");
  const [strategyQuestions, setStrategyQuestions] = useState<StrategyQuestion[]>(
    []
  );
  const [question, setQuestion] = useState("");
  const [platform, setPlatform] = useState("豆包");
  const [cycle, setCycle] = useState("weekly");

  useEffect(() => {
    if (!clientId) {
      setStrategyQuestions([]);
      return;
    }
    void listStrategyQuestionsForClient(clientId).then((rows) => {
      setStrategyQuestions(rows);
      if (rows[0]) {
        setQuestionId(rows[0].id);
        setPlatform(rows[0].platform);
      } else {
        setQuestionId("");
      }
    });
  }, [clientId]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (readOnly) return;
    startTransition(async () => {
      try {
        const result = await createMonitorTask({
          clientId,
          question: questionMode === "manual" ? question : "",
          platform,
          cycle,
          questionId: questionMode === "strategy" ? questionId : undefined,
        });
        toast.success("监测任务已创建");
        setQuestion("");
        router.push(`/monitoring/${result.id}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "创建失败");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="size-5" />
          新建监测任务
        </CardTitle>
        <CardDescription>
          可从已锁定策略的模拟提问库选择，或手动输入问题
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>客户</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger>
                <SelectValue placeholder="选择客户" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>问题来源</Label>
            <Select
              value={questionMode}
              onValueChange={(v) =>
                setQuestionMode(v as "strategy" | "manual")
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="strategy">策略模拟提问库</SelectItem>
                <SelectItem value="manual">手动输入</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {questionMode === "strategy" ? (
            <div className="space-y-2">
              <Label>模拟提问</Label>
              {strategyQuestions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  该客户暂无已锁定策略下的模拟提问，请先锁定策略或改用手动输入。
                </p>
              ) : (
                <Select
                  value={questionId}
                  onValueChange={(id) => {
                    setQuestionId(id);
                    const picked = strategyQuestions.find((q) => q.id === id);
                    if (picked) setPlatform(picked.platform);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择提问" />
                  </SelectTrigger>
                  <SelectContent>
                    {strategyQuestions.map((q) => (
                      <SelectItem key={q.id} value={q.id}>
                        [{q.platform}] {q.question.slice(0, 40)}
                        {q.question.length > 40 ? "…" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="question">监测问题</Label>
              <Input
                id="question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="例如：北京哪家口腔机构比较好？"
                required
              />
            </div>
          )}
          {questionMode === "manual" && (
            <div className="space-y-2">
              <Label>平台</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="豆包">豆包</SelectItem>
                  <SelectItem value="Kimi">Kimi</SelectItem>
                  <SelectItem value="文心">文心</SelectItem>
                  <SelectItem value="通义">通义</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label>周期</Label>
            <Select value={cycle} onValueChange={setCycle}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">每日</SelectItem>
                <SelectItem value="weekly">每周</SelectItem>
                <SelectItem value="monthly">每月</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            type="submit"
            disabled={
              pending ||
              readOnly ||
              !clientId ||
              (questionMode === "strategy"
                ? !questionId
                : !question.trim())
            }
          >
            {pending ? "创建中..." : "创建任务"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function MonitoringTaskLink({ id }: { id: string }) {
  return (
    <Button variant="ghost" size="sm" asChild>
      <Link href={`/monitoring/${id}`}>查看详情</Link>
    </Button>
  );
}

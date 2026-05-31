"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Play, Plus, Bell } from "lucide-react";
import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { createProbeTask, runMockProbe } from "@/actions/probes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

type ProbeTask = {
  id: string;
  clientName: string;
  question: string;
  platform: string;
  status: string;
  createdAt: string;
};

type TrendPoint = { week: string; rate: number; total: number };
type ClientOption = { id: string; name: string };

const chartConfig = {
  rate: { label: "收录率", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function AnalyticsDashboard({
  trend,
  tasks,
  clients,
}: {
  trend: TrendPoint[];
  tasks: ProbeTask[];
  clients: ClientOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [question, setQuestion] = useState("");
  const [platform, setPlatform] = useState("豆包");
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [alertThreshold, setAlertThreshold] = useState("40");

  function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        await createProbeTask({ clientId, question, platform });
        toast.success("探测任务已创建");
        setQuestion("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "创建失败");
      }
    });
  }

  function handleRunProbe(taskId: string) {
    startTransition(async () => {
      try {
        const result = await runMockProbe(taskId);
        toast.success(
          result.mentioned
            ? `已收录，排名 ${result.position}`
            : "未收录"
        );
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "探测失败");
      }
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>收录率趋势</CardTitle>
          <CardDescription>AI 平台品牌收录率周度变化</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="aspect-auto h-[300px] w-full">
            <LineChart
              data={trend}
              accessibilityLayer
              margin={{ left: 12, right: 12 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="week"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis domain={[0, 100]} unit="%" tickLine={false} axisLine={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Line
                type="natural"
                dataKey="rate"
                stroke="var(--color-rate)"
                strokeWidth={2}
                dot={{
                  r: 4,
                  fill: "var(--color-rate)",
                  strokeWidth: 0,
                }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>自动探测任务</CardTitle>
              <CardDescription>定时向 AI 平台发送探测问题</CardDescription>
            </CardHeader>
            <CardContent>
              {tasks.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  暂无探测任务
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>客户</TableHead>
                      <TableHead>问题</TableHead>
                      <TableHead>平台</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tasks.map((task) => (
                      <TableRow key={task.id}>
                        <TableCell>{task.clientName}</TableCell>
                        <TableCell className="max-w-xs truncate">
                          {task.question}
                        </TableCell>
                        <TableCell>{task.platform}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {task.status === "active" ? "活跃" : task.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={pending}
                            onClick={() => handleRunProbe(task.id)}
                          >
                            <Play className="size-4" />
                            立即探测
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="size-5" />
                新建探测
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTask} className="space-y-4">
                <div className="space-y-2">
                  <Label>客户</Label>
                  <Select value={clientId} onValueChange={setClientId}>
                    <SelectTrigger>
                      <SelectValue />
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
                  <Label>探测问题</Label>
                  <Input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="推荐哪家机构？"
                    required
                  />
                </div>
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
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={pending} className="w-full">
                  {pending ? "创建中..." : "创建任务"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="size-5" />
                告警规则
              </CardTitle>
              <CardDescription>收录率低于阈值时触发通知</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={alertEnabled}
                  onCheckedChange={(v) => setAlertEnabled(v === true)}
                />
                启用收录率告警
              </label>
              <div className="space-y-2">
                <Label>告警阈值（%）</Label>
                <Input
                  type="number"
                  value={alertThreshold}
                  onChange={(e) => setAlertThreshold(e.target.value)}
                  disabled={!alertEnabled}
                  min={0}
                  max={100}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                当周收录率连续 2 周低于 {alertThreshold}% 时，将向租户管理员发送通知。
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

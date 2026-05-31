"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";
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
import { Progress } from "@/components/ui/progress";

type EvalMetrics = {
  overallScore: number;
  metrics: { name: string; value: number; target: number }[];
  trend: { week: string; recall: number; accuracy: number }[];
  sampleQueries: { query: string; hit: boolean; score: number }[];
  evaluatedAt: string;
};

const trendConfig = {
  recall: { label: "召回率", color: "var(--chart-1)" },
  accuracy: { label: "准确率", color: "var(--chart-2)" },
} satisfies ChartConfig;

const metricsConfig = {
  value: { label: "得分", color: "var(--chart-1)" },
  target: { label: "目标", color: "var(--chart-3)" },
} satisfies ChartConfig;

export function KnowledgeEvalDashboard({ data }: { data: EvalMetrics }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader className="pb-2">
            <CardDescription>综合评分</CardDescription>
            <CardTitle className="text-3xl">{data.overallScore}</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={data.overallScore} className="h-2" />
          </CardContent>
        </Card>
        {data.metrics.map((m) => (
          <Card key={m.name}>
            <CardHeader className="pb-2">
              <CardDescription>{m.name}</CardDescription>
              <CardTitle className="text-2xl">{m.value}%</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">目标 {m.target}%</p>
              <Progress value={m.value} className="h-1.5 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>召回率 / 准确率趋势</CardTitle>
            <CardDescription>近 4 周 RAG 评估变化</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={trendConfig} className="aspect-auto h-[280px] w-full">
              <LineChart
                data={data.trend}
                accessibilityLayer
                margin={{ left: 12, right: 12 }}
              >
                <CartesianGrid vertical={false} />
                <XAxis dataKey="week" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="recall"
                  stroke="var(--color-recall)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="accuracy"
                  stroke="var(--color-accuracy)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>指标对比</CardTitle>
            <CardDescription>当前得分 vs 目标值</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={metricsConfig} className="h-[280px] w-full">
              <BarChart
                data={data.metrics.map((m) => ({
                  name: m.name,
                  value: m.value,
                  target: m.target,
                }))}
                accessibilityLayer
              >
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="value" fill="var(--color-value)" radius={4} />
                <Bar dataKey="target" fill="var(--color-target)" radius={4} opacity={0.4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>样本查询评估</CardTitle>
          <CardDescription>
            评估时间：{new Date(data.evaluatedAt).toLocaleString("zh-CN")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>查询</TableHead>
                <TableHead>命中</TableHead>
                <TableHead>相似度</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.sampleQueries.map((q, i) => (
                <TableRow key={i}>
                  <TableCell>{q.query}</TableCell>
                  <TableCell>
                    <Badge variant={q.hit ? "default" : "destructive"}>
                      {q.hit ? "命中" : "未命中"}
                    </Badge>
                  </TableCell>
                  <TableCell>{(q.score * 100).toFixed(0)}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

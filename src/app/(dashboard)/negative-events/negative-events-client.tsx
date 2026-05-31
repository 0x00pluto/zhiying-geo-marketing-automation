"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  updateNegativeStatus,
  createStandaloneNegative,
} from "@/actions/negative";
import { useReadOnly } from "@/components/layout/read-only-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type NegativeEvent = {
  id: string;
  clientName: string;
  summary: string;
  severity: string;
  status: string;
  source: string | null;
  createdAt: string;
};

type ClientOption = { id: string; name: string };

const severityLabels: Record<string, string> = {
  low: "低",
  medium: "中",
  high: "高",
};

const statusLabels: Record<string, string> = {
  new: "新建",
  notified: "已通知",
  archived: "已归档",
};

function severityVariant(severity: string) {
  switch (severity) {
    case "high":
      return "destructive" as const;
    case "medium":
      return "default" as const;
    default:
      return "secondary" as const;
  }
}

export function NegativeEventsClient({
  events,
  clients,
  initialSeverity,
}: {
  events: NegativeEvent[];
  clients: ClientOption[];
  initialSeverity: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const readOnly = useReadOnly();
  const [severity, setSeverity] = useState(initialSeverity);
  const [showForm, setShowForm] = useState(false);
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [summary, setSummary] = useState("");
  const [eventSeverity, setEventSeverity] = useState("medium");

  function handleFilter(s: string) {
    setSeverity(s);
    router.push(s === "all" ? "/negative-events" : `/negative-events?severity=${s}`);
  }

  function handleStatusUpdate(id: string, status: "new" | "notified" | "archived") {
    startTransition(async () => {
      try {
        await updateNegativeStatus(id, status);
        toast.success("状态已更新");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "更新失败");
      }
    });
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        await createStandaloneNegative({
          clientId,
          summary,
          severity: eventSeverity as "low" | "medium" | "high",
        });
        toast.success("负面事件已创建");
        setSummary("");
        setShowForm(false);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "创建失败");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Tabs value={severity} onValueChange={handleFilter}>
          <TabsList>
            <TabsTrigger value="all">全部</TabsTrigger>
            <TabsTrigger value="high">高</TabsTrigger>
            <TabsTrigger value="medium">中</TabsTrigger>
            <TabsTrigger value="low">低</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button onClick={() => setShowForm(!showForm)} disabled={readOnly}>
          <Plus className="size-4" />
          {readOnly ? "只读不可录入" : "手动录入"}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5" />
              录入负面事件
            </CardTitle>
            <CardDescription>高严重度事件将自动通知租户管理员</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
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
                  <Label>严重度</Label>
                  <Select value={eventSeverity} onValueChange={setEventSeverity}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">低</SelectItem>
                      <SelectItem value="medium">中</SelectItem>
                      <SelectItem value="high">高</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>事件摘要</Label>
                <Textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="描述负面信息内容与来源"
                  required
                  rows={3}
                />
              </div>
              <Button type="submit" disabled={pending}>
                {pending ? "提交中..." : "创建事件"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>负面事件台账</CardTitle>
          <CardDescription>共 {events.length} 条记录</CardDescription>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              暂无负面事件
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>客户</TableHead>
                  <TableHead>摘要</TableHead>
                  <TableHead>严重度</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>来源</TableHead>
                  <TableHead>时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell>{ev.clientName}</TableCell>
                    <TableCell className="max-w-xs truncate">{ev.summary}</TableCell>
                    <TableCell>
                      <Badge variant={severityVariant(ev.severity)}>
                        {severityLabels[ev.severity] ?? ev.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {statusLabels[ev.status] ?? ev.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{ev.source ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(ev.createdAt).toLocaleString("zh-CN")}
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      {!readOnly && ev.status === "new" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={pending}
                          onClick={() => handleStatusUpdate(ev.id, "notified")}
                        >
                          标记已通知
                        </Button>
                      )}
                      {!readOnly && ev.status !== "archived" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={pending}
                          onClick={() => handleStatusUpdate(ev.id, "archived")}
                        >
                          归档
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

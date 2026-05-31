"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { listAuditLogs } from "@/actions/audit";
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
import { formatAuditAction, formatAuditDetail } from "@/lib/audit/labels";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type AuditLog = {
  id: string;
  userName: string | null;
  action: string;
  resource: string | null;
  resourceId: string | null;
  detail: string | null;
  ip: string | null;
  createdAt: string;
};

export function AuditLogClient({ initialLogs }: { initialLogs: AuditLog[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [logs, setLogs] = useState(initialLogs);
  const [action, setAction] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await listAuditLogs({
        action: action || undefined,
        startDate: startDate || undefined,
        endDate: endDate ? `${endDate}T23:59:59.999Z` : undefined,
      });
      setLogs(result);
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>查询条件</CardTitle>
          <CardDescription>按操作类型与时间范围筛选审计日志</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2">
              <Label htmlFor="action">操作类型</Label>
              <Input
                id="action"
                value={action}
                onChange={(e) => setAction(e.target.value)}
                placeholder="如 monitor、negative"
                className="w-48"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="start">开始日期</Label>
              <Input
                id="start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">结束日期</Label>
              <Input
                id="end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={pending}>
              <Search className="size-4" />
              {pending ? "查询中..." : "查询"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>审计日志</CardTitle>
          <CardDescription>共 {logs.length} 条记录（最多显示 200 条）</CardDescription>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              暂无审计日志
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>时间</TableHead>
                  <TableHead>操作人</TableHead>
                  <TableHead>操作</TableHead>
                  <TableHead>资源</TableHead>
                  <TableHead>详情</TableHead>
                  <TableHead>IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("zh-CN")}
                    </TableCell>
                    <TableCell>{log.userName ?? "系统"}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatAuditAction(log.action)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {log.resource ?? "—"}
                      {log.resourceId && (
                        <span className="block text-muted-foreground truncate max-w-24">
                          {log.resourceId.slice(0, 8)}…
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-sm">
                      {formatAuditDetail(log.detail)}
                    </TableCell>
                    <TableCell className="text-xs">{log.ip ?? "—"}</TableCell>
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

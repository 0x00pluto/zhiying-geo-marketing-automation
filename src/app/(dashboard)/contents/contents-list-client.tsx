"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ContentRow = {
  id: string;
  type: string;
  title: string;
  status: string;
  version: number;
  clientName: string | null;
  campaignName: string | null;
  updatedAt: string;
};

const TYPE_LABEL: Record<string, string> = {
  qa: "Q&A",
  news: "新闻稿",
};

const STATUS_LABEL: Record<string, string> = {
  draft: "草稿",
  review: "审核中",
  approved: "已通过",
  exported: "已导出",
};

type Props = {
  initialContents: ContentRow[];
};

export function ContentsListClient({ initialContents }: Props) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    return initialContents.filter((c) => {
      if (typeFilter !== "all" && c.type !== typeFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      return true;
    });
  }, [initialContents, typeFilter, statusFilter]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">内容列表</CardTitle>
          <CardDescription>
            显示 {filtered.length} / {initialContents.length} 条
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="类型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部类型</SelectItem>
              <SelectItem value="qa">Q&A</SelectItem>
              <SelectItem value="news">新闻稿</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部状态</SelectItem>
              <SelectItem value="draft">草稿</SelectItem>
              <SelectItem value="review">审核中</SelectItem>
              <SelectItem value="approved">已通过</SelectItem>
              <SelectItem value="exported">已导出</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            暂无符合条件的内容
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>标题</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>客户</TableHead>
                <TableHead>营销目标</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>版本</TableHead>
                <TableHead>更新时间</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium max-w-[240px] truncate">
                    {c.title}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {TYPE_LABEL[c.type] ?? c.type}
                    </Badge>
                  </TableCell>
                  <TableCell>{c.clientName ?? "—"}</TableCell>
                  <TableCell>{c.campaignName ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {STATUS_LABEL[c.status] ?? c.status}
                    </Badge>
                  </TableCell>
                  <TableCell>v{c.version}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(c.updatedAt).toLocaleString("zh-CN")}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/contents/${c.id}`}>编辑</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { importSourceUrl } from "@/actions/sources";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

type ImportRow = {
  id: string;
  url: string | null;
  clientName: string | null;
  status: string;
  qualityScore: number | null;
  createdAt: string;
};

type SourceRecord = {
  id: string;
  title: string | null;
  body: string | null;
  organization: string | null;
  product: string | null;
  region: string | null;
};

type ClientOption = { id: string; name: string };

function qualityColor(score: number | null) {
  if (score === null) return "secondary";
  if (score >= 80) return "default";
  if (score >= 60) return "outline";
  return "destructive";
}

export function SourcesPageClient({
  imports: initialImports,
  clients,
  recordsMap,
}: {
  imports: ImportRow[];
  clients: ClientOption[];
  recordsMap: Record<string, SourceRecord[]>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [url, setUrl] = useState("");
  const [clientId, setClientId] = useState("none");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function handleImport(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const result = await importSourceUrl({
          url,
          clientId: clientId === "none" ? undefined : clientId,
        });
        toast.success(
          `导入完成，质量分 ${result.qualityScore}，解析 ${result.recordCount} 条记录`
        );
        setUrl("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "导入失败");
      }
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="size-5" />
            URL 导入
          </CardTitle>
          <CardDescription>从网页 URL 解析信源内容</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleImport} className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2 flex-1 min-w-[240px]">
              <Label htmlFor="url">网页 URL</Label>
              <Input
                id="url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/about"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>关联客户</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">不关联</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? "解析中..." : "开始导入"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>导入记录</CardTitle>
          <CardDescription>共 {initialImports.length} 次导入</CardDescription>
        </CardHeader>
        <CardContent>
          {initialImports.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              暂无导入记录
            </p>
          ) : (
            <div className="space-y-2">
              {initialImports.map((imp) => {
                const records = recordsMap[imp.id] ?? [];
                const isOpen = expandedId === imp.id;
                return (
                  <Collapsible
                    key={imp.id}
                    open={isOpen}
                    onOpenChange={() => setExpandedId(isOpen ? null : imp.id)}
                  >
                    <div className="rounded-lg border">
                      <CollapsibleTrigger className="flex w-full items-center justify-between p-4 hover:bg-muted/50">
                        <div className="flex items-center gap-4 text-left">
                          <div>
                            <p className="text-sm font-medium truncate max-w-md">
                              {imp.url ?? "—"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {imp.clientName ?? "未关联"} ·{" "}
                              {new Date(imp.createdAt).toLocaleString("zh-CN")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {imp.qualityScore !== null && (
                            <div className="text-right space-y-1">
                              <Badge variant={qualityColor(imp.qualityScore)}>
                                质量 {imp.qualityScore}
                              </Badge>
                              <Progress value={imp.qualityScore} className="h-1 w-20" />
                            </div>
                          )}
                          <Badge variant="outline">
                            {imp.status === "completed" ? "已完成" : imp.status}
                          </Badge>
                          {isOpen ? (
                            <ChevronUp className="size-4" />
                          ) : (
                            <ChevronDown className="size-4" />
                          )}
                        </div>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="border-t px-4 pb-4">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>标题</TableHead>
                                <TableHead>机构</TableHead>
                                <TableHead>产品</TableHead>
                                <TableHead>区域</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {records.map((r) => (
                                <TableRow key={r.id}>
                                  <TableCell className="max-w-xs">
                                    <p className="font-medium truncate">{r.title}</p>
                                    <p className="text-xs text-muted-foreground line-clamp-2">
                                      {r.body}
                                    </p>
                                  </TableCell>
                                  <TableCell>{r.organization ?? "—"}</TableCell>
                                  <TableCell>{r.product ?? "—"}</TableCell>
                                  <TableCell>{r.region ?? "—"}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

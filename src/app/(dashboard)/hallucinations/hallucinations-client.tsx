"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ScanSearch } from "lucide-react";
import { toast } from "sonner";
import {
  detectHallucinations,
  updateFlagStatus,
} from "@/actions/hallucinations";
import { Button } from "@/components/ui/button";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type Flag = {
  id: string;
  clientName: string;
  claim: string;
  factCheck: string | null;
  suggestion: string | null;
  status: string;
  createdAt: string;
};

type ClientOption = { id: string; name: string };

export function HallucinationsClient({
  flags: initialFlags,
  clients,
}: {
  flags: Flag[];
  clients: ClientOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [claimsText, setClaimsText] = useState("");

  function handleDetect(e: React.FormEvent) {
    e.preventDefault();
    const claims = claimsText.split("\n").filter((l) => l.trim());
    if (claims.length === 0) {
      toast.error("请输入至少一条待检测声明");
      return;
    }
    startTransition(async () => {
      try {
        const result = await detectHallucinations({ clientId, claims });
        toast.success(`检测完成，标记 ${result.flaggedCount} 条疑似幻觉`);
        setClaimsText("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "检测失败");
      }
    });
  }

  function handleResolve(id: string) {
    startTransition(async () => {
      try {
        await updateFlagStatus(id, "resolved");
        toast.success("已标记为已处理");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "更新失败");
      }
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScanSearch className="size-5" />
            幻觉检测
          </CardTitle>
          <CardDescription>
            将 AI 生成内容与知识库对比，识别无事实依据的声明
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleDetect} className="space-y-4">
            <div className="space-y-2">
              <Label>客户</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger className="max-w-xs">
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
              <Label>待检测声明（每行一条）</Label>
              <Textarea
                value={claimsText}
                onChange={(e) => setClaimsText(e.target.value)}
                placeholder={"我司拥有 500 家连锁门店\n产品通过 FDA 认证\n..."}
                rows={5}
              />
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? "检测中..." : "开始检测"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>幻觉标记列表</CardTitle>
          <CardDescription>共 {initialFlags.length} 条待处理标记</CardDescription>
        </CardHeader>
        <CardContent>
          {initialFlags.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              暂无幻觉标记
            </p>
          ) : (
            <div className="space-y-4">
              {initialFlags.map((flag) => (
                <div key={flag.id} className="rounded-lg border p-4 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{flag.clientName}</Badge>
                        <Badge
                          variant={flag.status === "open" ? "destructive" : "secondary"}
                        >
                          {flag.status === "open" ? "待处理" : "已处理"}
                        </Badge>
                      </div>
                      <p className="font-medium text-sm">{flag.claim}</p>
                    </div>
                    {flag.status === "open" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pending}
                        onClick={() => handleResolve(flag.id)}
                      >
                        标记已处理
                      </Button>
                    )}
                  </div>
                  {flag.factCheck && (
                    <Alert variant="destructive">
                      <AlertTitle>事实核查</AlertTitle>
                      <AlertDescription>{flag.factCheck}</AlertDescription>
                    </Alert>
                  )}
                  {flag.suggestion && (
                    <div className="rounded bg-muted/50 p-3">
                      <p className="text-xs font-medium text-muted-foreground mb-1">
                        修正建议草稿
                      </p>
                      <p className="text-sm">{flag.suggestion}</p>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {new Date(flag.createdAt).toLocaleString("zh-CN")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

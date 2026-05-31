"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { rechargeTenant } from "@/actions/platform";
import type { TenantRow } from "@/actions/platform";
import { Button } from "@/components/ui/button";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type CreditsRechargeClientProps = {
  tenants: TenantRow[];
};

export function CreditsRechargeClient({ tenants }: CreditsRechargeClientProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tenantId, setTenantId] = useState(tenants[0]?.id ?? "");

  function handleRecharge(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await rechargeTenant({
          tenantId,
          amount: Number(form.get("amount")),
          note: (form.get("note") as string) || undefined,
        });
        toast.success("充值成功");
        router.refresh();
        (e.target as HTMLFormElement).reset();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "充值失败");
      }
    });
  }

  const selected = tenants.find((t) => t.id === tenantId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">积分充值</h1>
        <p className="text-sm text-muted-foreground mt-1">
          为租户手动充值积分，流水可在租户积分中心查看
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>充值表单</CardTitle>
            <CardDescription>按线下合同约定为租户补充额度</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRecharge} className="space-y-4">
              <div className="space-y-2">
                <Label>目标租户</Label>
                <Select value={tenantId} onValueChange={setTenantId}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择租户" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}（余额 {t.balance.toLocaleString()}）
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">充值点数</Label>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  min={1}
                  required
                  placeholder="如 1000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="note">备注</Label>
                <Textarea
                  id="note"
                  name="note"
                  placeholder="合同编号或充值说明"
                  rows={2}
                />
              </div>
              <Button type="submit" className="w-full" disabled={pending || !tenantId}>
                {pending ? "充值中..." : "确认充值"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>租户余额概览</CardTitle>
            <CardDescription>当前选中租户信息</CardDescription>
          </CardHeader>
          <CardContent>
            {selected ? (
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">租户名称</dt>
                  <dd className="font-medium">{selected.name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">类型</dt>
                  <dd>
                    {selected.type === "AGENCY" ? "GEO 服务公司" : "商家"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">当前余额</dt>
                  <dd className="text-2xl font-bold tabular-nums">
                    {selected.balance.toLocaleString()} 点
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">低余额预警线</dt>
                  <dd>{selected.lowBalanceThreshold} 点</dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">请先开通租户</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

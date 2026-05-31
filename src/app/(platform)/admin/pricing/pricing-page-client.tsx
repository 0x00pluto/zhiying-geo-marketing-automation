"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateCreditRule } from "@/actions/platform";
import type { CreditRuleRow, TenantRow } from "@/actions/platform";
import type { CreditOperation } from "@/lib/credits/operations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Label } from "@/components/ui/label";

type PricingPageClientProps = {
  rules: CreditRuleRow[];
  tenants: TenantRow[];
};

export function PricingPageClient({ rules, tenants }: PricingPageClientProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleUpdate(
    operation: CreditOperation,
    points: number,
    tenantId?: string
  ) {
    startTransition(async () => {
      try {
        await updateCreditRule({ operation, points, tenantId });
        toast.success("扣点单价已更新");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "更新失败");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">扣点定价</h1>
        <p className="text-sm text-muted-foreground mt-1">
          配置全局扣点单价，支持租户级覆盖（VIP 定价）
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>全局扣点规则</CardTitle>
          <CardDescription>适用于所有租户的默认单价</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>操作</TableHead>
                <TableHead>说明</TableHead>
                <TableHead className="w-32">扣点数</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.map((rule) => (
                <RuleRow
                  key={rule.id}
                  rule={rule}
                  pending={pending}
                  onSave={(points) =>
                    handleUpdate(rule.operation as CreditOperation, points)
                  }
                />
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>租户级单价覆盖</CardTitle>
          <CardDescription>为特定租户设置优惠或定制价格</CardDescription>
        </CardHeader>
        <CardContent>
          <TenantOverrideForm
            rules={rules}
            tenants={tenants}
            pending={pending}
            onSave={handleUpdate}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function RuleRow({
  rule,
  pending,
  onSave,
}: {
  rule: CreditRuleRow;
  pending: boolean;
  onSave: (points: number) => void;
}) {
  return (
    <TableRow>
      <TableCell className="font-mono text-xs">{rule.operation}</TableCell>
      <TableCell>{rule.label}</TableCell>
      <TableCell>
        <Input
          type="number"
          min={0}
          defaultValue={rule.points}
          id={`rule-${rule.operation}`}
          className="h-8"
        />
      </TableCell>
      <TableCell>
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => {
            const input = document.getElementById(
              `rule-${rule.operation}`
            ) as HTMLInputElement;
            onSave(Number(input.value));
          }}
        >
          保存
        </Button>
      </TableCell>
    </TableRow>
  );
}

function TenantOverrideForm({
  rules,
  tenants,
  pending,
  onSave,
}: {
  rules: CreditRuleRow[];
  tenants: TenantRow[];
  pending: boolean;
  onSave: (operation: CreditOperation, points: number, tenantId: string) => void;
}) {
  const [tenantId, setTenantId] = useState(tenants[0]?.id ?? "");
  const [operation, setOperation] = useState(rules[0]?.operation ?? "");
  const [points, setPoints] = useState("");

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="space-y-2">
        <Label>租户</Label>
        <Select value={tenantId} onValueChange={setTenantId}>
          <SelectTrigger>
            <SelectValue placeholder="选择租户" />
          </SelectTrigger>
          <SelectContent>
            {tenants.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>操作类型</Label>
        <Select value={operation} onValueChange={setOperation}>
          <SelectTrigger>
            <SelectValue placeholder="选择操作" />
          </SelectTrigger>
          <SelectContent>
            {rules.map((r) => (
              <SelectItem key={r.operation} value={r.operation}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="override-points">覆盖扣点数</Label>
        <Input
          id="override-points"
          type="number"
          min={0}
          value={points}
          onChange={(e) => setPoints(e.target.value)}
          required
        />
      </div>
      <div className="flex items-end">
        <Button
          type="button"
          disabled={pending || !tenantId || !operation || !points}
          className="w-full"
          onClick={() =>
            onSave(operation as CreditOperation, Number(points), tenantId)
          }
        >
          {pending ? "保存中..." : "设置覆盖"}
        </Button>
      </div>
    </div>
  );
}

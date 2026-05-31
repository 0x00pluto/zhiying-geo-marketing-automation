"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { createTenant, type TenantRow } from "@/actions/platform";
import type { PackagePlan } from "@/lib/credits/packages";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type TenantsPageClientProps = {
  tenants: TenantRow[];
  packagePlans: PackagePlan[];
};

export function TenantsPageClient({ tenants, packagePlans }: TenantsPageClientProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState<"MERCHANT" | "AGENCY">("AGENCY");
  const [packagePlanId, setPackagePlanId] = useState<PackagePlan["id"]>("professional");

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await createTenant({
          name: form.get("name") as string,
          type,
          packagePlanId,
        });
        toast.success("租户已开通，初始积分已按套餐绑定");
        setOpen(false);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "创建失败");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">租户管理</h1>
          <p className="text-sm text-muted-foreground mt-1">
            开通与管理平台租户账户
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" />
              开通租户
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>开通新租户</DialogTitle>
              <DialogDescription>
                创建租户并可选分配初始积分
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">租户名称</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label>类型</Label>
                <Select
                  value={type}
                  onValueChange={(v) => setType(v as "MERCHANT" | "AGENCY")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AGENCY">GEO 服务公司</SelectItem>
                    <SelectItem value="MERCHANT">商家</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>积分套餐</Label>
                <Select
                  value={packagePlanId}
                  onValueChange={(v) =>
                    setPackagePlanId(v as PackagePlan["id"])
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {packagePlans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name}（{plan.monthlyCredits} 点/月）— {plan.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "创建中..." : "确认开通"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>租户列表</CardTitle>
          <CardDescription>共 {tenants.length} 个租户</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>名称</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>套餐</TableHead>
                <TableHead className="text-right">积分余额</TableHead>
                <TableHead>开通时间</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {t.type === "AGENCY" ? "服务公司" : "商家"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={t.status === "active" ? "default" : "secondary"}
                    >
                      {t.status === "active" ? "正常" : t.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {packagePlans.find((p) => p.id === t.packagePlan)?.name ??
                        "自定义"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-medium">
                    {t.balance.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(t.createdAt).toLocaleDateString("zh-CN")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

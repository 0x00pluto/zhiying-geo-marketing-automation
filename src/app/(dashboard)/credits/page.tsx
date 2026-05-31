import { getCreditOverview } from "@/actions/credits";
import { requireTenantSession } from "@/lib/auth/session";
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
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

const TYPE_LABELS: Record<string, string> = {
  recharge: "充值",
  deduct: "扣点",
  pre_deduct: "预扣",
  refund: "退回",
};

export default async function CreditsPage() {
  await requireTenantSession();
  const overview = await getCreditOverview();
  const isLow = overview.balance <= overview.lowBalanceThreshold;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="查看当前余额与积分流水明细" />

      {isLow && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" />
          <AlertTitle>余额预警</AlertTitle>
          <AlertDescription>
            当前余额 {overview.balance} 点，已低于预警阈值{" "}
            {overview.lowBalanceThreshold} 点，请及时联系平台续费。
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>当前余额</CardTitle>
          <CardDescription>租户积分账户可用额度</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold tabular-nums">
            {overview.balance.toLocaleString()}
            <span className="text-base font-normal text-muted-foreground ml-2">
              点
            </span>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>积分流水</CardTitle>
          <CardDescription>最近 50 条交易记录</CardDescription>
        </CardHeader>
        <CardContent>
          {overview.transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              暂无流水记录
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>时间</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>操作</TableHead>
                  <TableHead className="text-right">变动</TableHead>
                  <TableHead className="text-right">余额</TableHead>
                  <TableHead>备注</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="text-muted-foreground text-xs">
                      {new Date(tx.createdAt).toLocaleString("zh-CN")}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {TYPE_LABELS[tx.type] ?? tx.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {tx.operation ?? "—"}
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium tabular-nums ${
                        tx.amount >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {tx.amount >= 0 ? "+" : ""}
                      {tx.amount}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {tx.balanceAfter}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                      {tx.note ?? "—"}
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

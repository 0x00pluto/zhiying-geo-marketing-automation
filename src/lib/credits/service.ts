import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import {
  creditAccounts,
  creditTransactions,
  creditRules,
  tenantRuleOverrides,
} from "@/db/schema";
import type { CreditOperation } from "@/lib/credits/operations";
import { CreditInsufficientError } from "@/lib/credits/errors";
import { maybeNotifyLowBalance } from "@/lib/notifications/low-balance";

export type { CreditOperation };

export async function getOperationCost(
  tenantId: string,
  operation: CreditOperation
): Promise<number> {
  const [override] = await db
    .select()
    .from(tenantRuleOverrides)
    .where(
      and(
        eq(tenantRuleOverrides.tenantId, tenantId),
        eq(tenantRuleOverrides.operation, operation)
      )
    )
    .limit(1);
  if (override) return override.points;

  const [rule] = await db
    .select()
    .from(creditRules)
    .where(eq(creditRules.operation, operation))
    .limit(1);
  return rule?.points ?? 0;
}

export async function getBalance(tenantId: string): Promise<number> {
  const [account] = await db
    .select()
    .from(creditAccounts)
    .where(eq(creditAccounts.tenantId, tenantId))
    .limit(1);
  return account?.balance ?? 0;
}

export async function checkBalance(
  tenantId: string,
  operation: CreditOperation,
  quantity = 1
) {
  const unitCost = await getOperationCost(tenantId, operation);
  const cost = unitCost * quantity;
  const balance = await getBalance(tenantId);
  return { ok: balance >= cost, cost, balance };
}

export async function preDeduct(
  tenantId: string,
  operation: CreditOperation,
  operatorId: string,
  referenceId: string,
  quantity = 1
) {
  const { ok, cost, balance } = await checkBalance(tenantId, operation, quantity);
  if (!ok) {
    throw new CreditInsufficientError(operation, cost, balance);
  }

  const newBalance = balance - cost;
  await db
    .update(creditAccounts)
    .set({ balance: newBalance, updatedAt: new Date().toISOString() })
    .where(eq(creditAccounts.tenantId, tenantId));

  const [tx] = await db
    .insert(creditTransactions)
    .values({
      id: crypto.randomUUID(),
      tenantId,
      type: "pre_deduct",
      operation,
      amount: -cost,
      balanceAfter: newBalance,
      status: "pending",
      referenceId,
      operatorId,
      createdAt: new Date().toISOString(),
    })
    .returning();

  await maybeNotifyLowBalance(tenantId, newBalance);

  return { transactionId: tx.id, cost, balance: newBalance };
}

export async function confirmDeduct(referenceId: string) {
  await db
    .update(creditTransactions)
    .set({ status: "confirmed", type: "deduct" })
    .where(eq(creditTransactions.referenceId, referenceId));
}

export async function refundDeduct(referenceId: string) {
  const [tx] = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.referenceId, referenceId))
    .limit(1);
  if (!tx || tx.status !== "pending") return;

  const [account] = await db
    .select()
    .from(creditAccounts)
    .where(eq(creditAccounts.tenantId, tx.tenantId))
    .limit(1);
  if (!account) return;

  const refundAmount = Math.abs(tx.amount);
  const newBalance = account.balance + refundAmount;

  await db
    .update(creditAccounts)
    .set({ balance: newBalance, updatedAt: new Date().toISOString() })
    .where(eq(creditAccounts.tenantId, tx.tenantId));

  await db
    .update(creditTransactions)
    .set({ status: "refunded" })
    .where(eq(creditTransactions.id, tx.id));

  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    tenantId: tx.tenantId,
    type: "refund",
    operation: tx.operation ?? undefined,
    amount: refundAmount,
    balanceAfter: newBalance,
    status: "confirmed",
    referenceId,
    operatorId: tx.operatorId ?? undefined,
    note: "任务失败退回",
    createdAt: new Date().toISOString(),
  });
}

export async function rechargeCredits(
  tenantId: string,
  amount: number,
  operatorId: string,
  note?: string
) {
  const [account] = await db
    .select()
    .from(creditAccounts)
    .where(eq(creditAccounts.tenantId, tenantId))
    .limit(1);
  if (!account) throw new Error("积分账户不存在");

  const newBalance = account.balance + amount;
  await db
    .update(creditAccounts)
    .set({ balance: newBalance, updatedAt: new Date().toISOString() })
    .where(eq(creditAccounts.tenantId, tenantId));

  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    tenantId,
    type: "recharge",
    amount,
    balanceAfter: newBalance,
    status: "confirmed",
    operatorId,
    note,
    createdAt: new Date().toISOString(),
  });

  return newBalance;
}

"use server";

import { eq, desc } from "drizzle-orm";
import { db } from "@/db";
import {
  creditAccounts,
  creditTransactions,
  tenants,
} from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { checkBalance, getBalance, getOperationCost } from "@/lib/credits/service";
import type { CreditOperation } from "@/lib/credits/operations";

export type CreditTransactionRow = {
  id: string;
  type: string;
  operation: string | null;
  amount: number;
  balanceAfter: number;
  status: string;
  note: string | null;
  createdAt: string;
};

export type CreditOverview = {
  balance: number;
  lowBalanceThreshold: number;
  transactions: CreditTransactionRow[];
};

export async function getCreditOverview(): Promise<CreditOverview> {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "credit.view");

  const balance = await getBalance(session.user.tenantId);

  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, session.user.tenantId))
    .limit(1);

  const transactions = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.tenantId, session.user.tenantId))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(50);

  return {
    balance,
    lowBalanceThreshold: tenant?.lowBalanceThreshold ?? 100,
    transactions: transactions.map((tx) => ({
      id: tx.id,
      type: tx.type,
      operation: tx.operation,
      amount: tx.amount,
      balanceAfter: tx.balanceAfter,
      status: tx.status,
      note: tx.note,
      createdAt: tx.createdAt,
    })),
  };
}

export async function estimateCreditCost(
  operation: CreditOperation,
  quantity = 1
) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "credit.view");

  const unitCost = await getOperationCost(session.user.tenantId, operation);
  const cost = unitCost * quantity;
  const balance = await checkBalance(
    session.user.tenantId,
    operation,
    quantity
  );

  return {
    operation,
    quantity,
    unitCost,
    cost,
    balance: balance.balance,
    ok: balance.ok,
  };
}

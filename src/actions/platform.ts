"use server";

import { eq, desc, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  tenants,
  creditAccounts,
  creditRules,
  tenantRuleOverrides,
  creditTransactions,
} from "@/db/schema";
import { requirePlatformSession } from "@/lib/auth/session";
import { rechargeCredits } from "@/lib/credits/service";
import { PACKAGE_PLANS, getPackagePlan, type PackagePlanId } from "@/lib/credits/packages";
import type { CreditOperation } from "@/lib/credits/operations";

export type TenantRow = {
  id: string;
  name: string;
  type: string;
  status: string;
  packagePlan: string | null;
  balance: number;
  lowBalanceThreshold: number;
  createdAt: string;
};

export type CreditRuleRow = {
  id: string;
  operation: string;
  label: string;
  points: number;
};

export async function listTenants(): Promise<TenantRow[]> {
  await requirePlatformSession();

  const allTenants = await db
    .select()
    .from(tenants)
    .orderBy(desc(tenants.createdAt));

  const accounts = await db.select().from(creditAccounts);
  const balanceMap = new Map(accounts.map((a) => [a.tenantId, a.balance]));

  return allTenants.map((t) => ({
    id: t.id,
    name: t.name,
    type: t.type,
    status: t.status,
    packagePlan: t.packagePlan,
    balance: balanceMap.get(t.id) ?? 0,
    lowBalanceThreshold: t.lowBalanceThreshold,
    createdAt: t.createdAt,
  }));
}

export async function listPackagePlans() {
  await requirePlatformSession();
  return PACKAGE_PLANS;
}

export async function createTenant(data: {
  name: string;
  type: "MERCHANT" | "AGENCY";
  packagePlanId?: PackagePlanId;
  initialCredits?: number;
}) {
  const session = await requirePlatformSession();

  const name = data.name.trim();
  if (!name) throw new Error("租户名称不能为空");

  const plan = data.packagePlanId
    ? getPackagePlan(data.packagePlanId)
    : undefined;
  const initialCredits =
    data.initialCredits ?? plan?.monthlyCredits ?? 0;

  const tenantId = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.insert(tenants).values({
    id: tenantId,
    name,
    type: data.type,
    status: "active",
    packagePlan: plan?.id ?? null,
    lowBalanceThreshold: 100,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(creditAccounts).values({
    id: crypto.randomUUID(),
    tenantId,
    balance: initialCredits,
    updatedAt: now,
  });

  if (initialCredits > 0) {
    await db.insert(creditTransactions).values({
      id: crypto.randomUUID(),
      tenantId,
      type: "recharge",
      amount: initialCredits,
      balanceAfter: initialCredits,
      status: "confirmed",
      operatorId: session.user.id,
      note: plan
        ? `开通套餐：${plan.name}（${plan.monthlyCredits} 点）`
        : "开通初始积分",
      createdAt: now,
    });
  }

  revalidatePath("/admin/tenants");
  revalidatePath("/admin/credits");
}

export async function rechargeTenant(data: {
  tenantId: string;
  amount: number;
  note?: string;
}) {
  const session = await requirePlatformSession();

  if (data.amount <= 0) throw new Error("充值金额须大于 0");

  await rechargeCredits(
    data.tenantId,
    data.amount,
    session.user.id,
    data.note?.trim() || "平台手动充值"
  );

  revalidatePath("/admin/tenants");
  revalidatePath("/admin/credits");
}

export async function listCreditRules(): Promise<CreditRuleRow[]> {
  await requirePlatformSession();
  return db.select().from(creditRules);
}

export async function updateCreditRule(data: {
  operation: CreditOperation;
  points: number;
  tenantId?: string;
}) {
  await requirePlatformSession();

  if (data.points < 0) throw new Error("扣点数不能为负数");
  const now = new Date().toISOString();

  if (data.tenantId) {
    const overrides = await db
      .select()
      .from(tenantRuleOverrides)
      .where(
        and(
          eq(tenantRuleOverrides.tenantId, data.tenantId),
          eq(tenantRuleOverrides.operation, data.operation)
        )
      )
      .limit(1);

    const matched = overrides[0];
    if (matched) {
      await db
        .update(tenantRuleOverrides)
        .set({ points: data.points, updatedAt: now })
        .where(eq(tenantRuleOverrides.id, matched.id));
    } else {
      await db.insert(tenantRuleOverrides).values({
        id: crypto.randomUUID(),
        tenantId: data.tenantId,
        operation: data.operation,
        points: data.points,
        updatedAt: now,
      });
    }
  } else {
    await db
      .update(creditRules)
      .set({ points: data.points, updatedAt: now })
      .where(eq(creditRules.operation, data.operation));
  }

  revalidatePath("/admin/pricing");
}

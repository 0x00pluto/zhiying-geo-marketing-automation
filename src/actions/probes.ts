"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { clients, probeResults, probeTasks } from "@/db/schema";
import { requireTenantSession, requireWritableTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/audit/log";

const now = () => new Date().toISOString();

export async function listProbeTasks() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "probe.manage");

  return db
    .select({
      id: probeTasks.id,
      clientId: probeTasks.clientId,
      clientName: clients.name,
      question: probeTasks.question,
      platform: probeTasks.platform,
      cron: probeTasks.cron,
      status: probeTasks.status,
      createdAt: probeTasks.createdAt,
    })
    .from(probeTasks)
    .innerJoin(clients, eq(probeTasks.clientId, clients.id))
    .where(eq(probeTasks.tenantId, session.user.tenantId))
    .orderBy(desc(probeTasks.createdAt));
}

export async function listProbeResults(taskId?: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "probe.manage");

  if (taskId) {
    const [task] = await db
      .select({ id: probeTasks.id })
      .from(probeTasks)
      .where(
        and(
          eq(probeTasks.id, taskId),
          eq(probeTasks.tenantId, session.user.tenantId)
        )
      )
      .limit(1);

    if (!task) throw new Error("探测任务不存在");

    return db
      .select()
      .from(probeResults)
      .where(eq(probeResults.taskId, taskId))
      .orderBy(desc(probeResults.probedAt));
  }

  const tasks = await db
    .select({ id: probeTasks.id })
    .from(probeTasks)
    .where(eq(probeTasks.tenantId, session.user.tenantId));

  if (tasks.length === 0) return [];

  const allResults = [];
  for (const task of tasks) {
    const results = await db
      .select({
        id: probeResults.id,
        taskId: probeResults.taskId,
        mentioned: probeResults.mentioned,
        position: probeResults.position,
        rawResponse: probeResults.rawResponse,
        probedAt: probeResults.probedAt,
        question: probeTasks.question,
        platform: probeTasks.platform,
      })
      .from(probeResults)
      .innerJoin(probeTasks, eq(probeResults.taskId, probeTasks.id))
      .where(eq(probeResults.taskId, task.id))
      .orderBy(desc(probeResults.probedAt))
      .limit(50);

    allResults.push(...results);
  }

  return allResults.sort(
    (a, b) => new Date(b.probedAt).getTime() - new Date(a.probedAt).getTime()
  );
}

export async function createProbeTask(input: {
  clientId: string;
  question: string;
  platform: string;
  cron?: string;
}) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "probe.manage");

  const [client] = await db
    .select({ id: clients.id })
    .from(clients)
    .where(
      and(
        eq(clients.id, input.clientId),
        eq(clients.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!client) throw new Error("客户不存在");

  const id = crypto.randomUUID();
  const timestamp = now();

  await db.insert(probeTasks).values({
    id,
    tenantId: session.user.tenantId,
    clientId: input.clientId,
    question: input.question.trim(),
    platform: input.platform,
    cron: input.cron ?? "0 9 * * 1",
    status: "active",
    createdAt: timestamp,
  });

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "probe.task.create",
    resource: "probe_task",
    resourceId: id,
    detail: input.question.trim(),
  });

  revalidatePath("/analytics");
  return { id };
}

export async function runMockProbe(taskId: string) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "probe.manage");

  const [task] = await db
    .select()
    .from(probeTasks)
    .where(
      and(
        eq(probeTasks.id, taskId),
        eq(probeTasks.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!task) throw new Error("探测任务不存在");

  await new Promise((r) => setTimeout(r, 800));

  const mentioned = Math.random() > 0.35;
  const positions = ["top3", "top5", "appeared", "not_appeared"] as const;
  const position = mentioned
    ? positions[Math.floor(Math.random() * 3)]
    : "not_appeared";

  const id = crypto.randomUUID();
  const timestamp = now();

  await db.insert(probeResults).values({
    id,
    taskId,
    mentioned,
    position,
    rawResponse: mentioned
      ? `【${task.platform} 回复】在回答「${task.question}」时提及了相关品牌，排名 ${position}。`
      : `【${task.platform} 回复】在回答「${task.question}」时未提及目标品牌。`,
    probedAt: timestamp,
  });

  revalidatePath("/analytics");
  return { id, mentioned, position };
}

function getWeekStartKey(date: Date) {
  const weekStart = new Date(date);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(date.getDate() - date.getDay());
  return weekStart.toISOString().slice(0, 10);
}

function buildWeeklyTrendBuckets(
  weekCount: number,
  byWeek: Map<string, { total: number; mentioned: number }>
) {
  const now = new Date();
  const trend = [];

  for (let i = weekCount - 1; i >= 0; i -= 1) {
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() - i * 7);
    const key = weekStart.toISOString().slice(0, 10);
    const data = byWeek.get(key);

    trend.push({
      week: key.slice(5),
      rate:
        data && data.total > 0
          ? Math.round((data.mentioned / data.total) * 100)
          : 0,
      total: data?.total ?? 0,
    });
  }

  return trend;
}

function buildDefaultInclusionTrend(weekCount = 8) {
  const sampleRates = [38, 42, 45, 48, 52, 55, 53, 58];
  const now = new Date();
  const trend = [];

  for (let i = weekCount - 1; i >= 0; i -= 1) {
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() - i * 7);
    const key = weekStart.toISOString().slice(0, 10);
    const index = weekCount - 1 - i;

    trend.push({
      week: key.slice(5),
      rate: sampleRates[index] ?? 50,
      total: 10 + index * 2,
    });
  }

  return trend;
}

export async function getInclusionTrend() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "probe.manage");

  const results = await listProbeResults();
  const byWeek = new Map<string, { total: number; mentioned: number }>();

  for (const r of results) {
    const key = getWeekStartKey(new Date(r.probedAt));
    const entry = byWeek.get(key) ?? { total: 0, mentioned: 0 };
    entry.total += 1;
    if (r.mentioned) entry.mentioned += 1;
    byWeek.set(key, entry);
  }

  if (results.length === 0) {
    return buildDefaultInclusionTrend();
  }

  return buildWeeklyTrendBuckets(8, byWeek);
}

"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  clients,
  monitorRecords,
  monitorTasks,
  negativeEvents,
  simulatedQuestions,
  strategies,
} from "@/db/schema";
import {
  requireTenantSession,
  requireWritableTenantSession,
} from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { dispatchNegativeAlert } from "@/lib/alerts/negative-alert";
import {
  preDeduct,
  confirmDeduct,
  refundDeduct,
} from "@/lib/credits/service";
import { logAudit } from "@/lib/audit/log";

const now = () => new Date().toISOString();

export type CreateMonitorTaskInput = {
  clientId: string;
  question: string;
  platform: string;
  cycle?: string;
  questionId?: string;
};

export async function listStrategyQuestionsForClient(clientId: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "monitor.manage");

  return db
    .select({
      id: simulatedQuestions.id,
      question: simulatedQuestions.question,
      platform: simulatedQuestions.platform,
      scenario: simulatedQuestions.scenario,
      strategyId: simulatedQuestions.strategyId,
      strategyVersion: strategies.version,
      campaignId: strategies.campaignId,
    })
    .from(simulatedQuestions)
    .innerJoin(strategies, eq(simulatedQuestions.strategyId, strategies.id))
    .where(
      and(
        eq(simulatedQuestions.tenantId, session.user.tenantId),
        eq(strategies.clientId, clientId),
        eq(strategies.status, "locked")
      )
    )
    .orderBy(desc(simulatedQuestions.updatedAt));
}

export async function listMonitorTasks() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "monitor.manage");

  return db
    .select({
      id: monitorTasks.id,
      clientId: monitorTasks.clientId,
      clientName: clients.name,
      question: monitorTasks.question,
      platform: monitorTasks.platform,
      cycle: monitorTasks.cycle,
      status: monitorTasks.status,
      createdAt: monitorTasks.createdAt,
    })
    .from(monitorTasks)
    .innerJoin(clients, eq(monitorTasks.clientId, clients.id))
    .where(eq(monitorTasks.tenantId, session.user.tenantId))
    .orderBy(desc(monitorTasks.createdAt));
}

export async function getMonitorTask(id: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "monitor.manage");

  const [task] = await db
    .select({
      id: monitorTasks.id,
      clientId: monitorTasks.clientId,
      clientName: clients.name,
      question: monitorTasks.question,
      platform: monitorTasks.platform,
      cycle: monitorTasks.cycle,
      status: monitorTasks.status,
      createdAt: monitorTasks.createdAt,
    })
    .from(monitorTasks)
    .innerJoin(clients, eq(monitorTasks.clientId, clients.id))
    .where(
      and(
        eq(monitorTasks.id, id),
        eq(monitorTasks.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  return task ?? null;
}

export async function listMonitorRecords(taskId: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "monitor.manage");

  return db
    .select()
    .from(monitorRecords)
    .where(
      and(
        eq(monitorRecords.taskId, taskId),
        eq(monitorRecords.tenantId, session.user.tenantId)
      )
    )
    .orderBy(desc(monitorRecords.recordedAt));
}

export async function createMonitorTask(input: CreateMonitorTaskInput) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "monitor.manage");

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

  let question = input.question.trim();
  let platform = input.platform;
  let questionId = input.questionId ?? null;

  if (input.questionId) {
    const [sq] = await db
      .select()
      .from(simulatedQuestions)
      .where(
        and(
          eq(simulatedQuestions.id, input.questionId),
          eq(simulatedQuestions.tenantId, session.user.tenantId)
        )
      )
      .limit(1);
    if (!sq) throw new Error("策略提问不存在");
    question = sq.question;
    platform = sq.platform;
    questionId = sq.id;
  }

  if (!question) throw new Error("请填写或选择监测问题");

  const id = crypto.randomUUID();
  const timestamp = now();

  await db.insert(monitorTasks).values({
    id,
    tenantId: session.user.tenantId,
    clientId: input.clientId,
    questionId,
    question,
    platform,
    cycle: input.cycle ?? "weekly",
    status: "active",
    createdAt: timestamp,
  });

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "monitor.task.create",
    resource: "monitor_task",
    resourceId: id,
    detail: question,
  });

  revalidatePath("/monitoring");
  return { id };
}

export async function recordMonitorResult(input: {
  taskId: string;
  position: string;
  note?: string;
  isNegative?: boolean;
  negativeSeverity?: "low" | "medium" | "high";
  screenshotUrl?: string;
}) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "monitor.manage");

  const [task] = await db
    .select()
    .from(monitorTasks)
    .where(
      and(
        eq(monitorTasks.id, input.taskId),
        eq(monitorTasks.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!task) throw new Error("监测任务不存在");

  const recordId = crypto.randomUUID();
  const timestamp = now();

  await db.insert(monitorRecords).values({
    id: recordId,
    tenantId: session.user.tenantId,
    taskId: input.taskId,
    position: input.position,
    screenshotUrl: input.screenshotUrl ?? null,
    note: input.note?.trim() ?? null,
    isNegative: input.isNegative ?? false,
    recordedBy: session.user.id,
    recordedAt: timestamp,
  });

  if (input.isNegative) {
    const severity = input.negativeSeverity ?? "medium";
    const summary =
      input.note?.trim() || `监测发现负面信息：${task.question}`;
    const eventId = crypto.randomUUID();

    await db.insert(negativeEvents).values({
      id: eventId,
      tenantId: session.user.tenantId,
      clientId: task.clientId,
      monitorRecordId: recordId,
      summary,
      severity,
      status: "new",
      source: "monitor",
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    await dispatchNegativeAlert({
      tenantId: session.user.tenantId,
      userId: session.user.id,
      eventId,
      summary,
      severity,
    });

    revalidatePath("/negative-events");
  }

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "monitor.record.create",
    resource: "monitor_record",
    resourceId: recordId,
    detail: `${input.position}${input.isNegative ? " (负面)" : ""}`,
  });

  revalidatePath("/monitoring");
  revalidatePath(`/monitoring/${input.taskId}`);
  return { id: recordId };
}

export async function generateMonitorReport(taskId: string) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "monitor.manage");

  const [task] = await db
    .select()
    .from(monitorTasks)
    .where(
      and(
        eq(monitorTasks.id, taskId),
        eq(monitorTasks.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!task) throw new Error("监测任务不存在");

  const records = await db
    .select()
    .from(monitorRecords)
    .where(eq(monitorRecords.taskId, taskId))
    .orderBy(desc(monitorRecords.recordedAt));

  const reportId = crypto.randomUUID();
  await preDeduct(
    session.user.tenantId,
    "monitor_report",
    session.user.id,
    reportId
  );

  try {
    await new Promise((r) => setTimeout(r, 1500));

    const appeared = records.filter((r) => r.position !== "not_appeared").length;
    const total = records.length;
    const rate = total > 0 ? Math.round((appeared / total) * 100) : 0;
    const negativeCount = records.filter((r) => r.isNegative).length;

    const report = {
      taskId,
      question: task.question,
      platform: task.platform,
      summary: `【${task.platform}】「${task.question}」共 ${total} 次监测，出现率 ${rate}%，负面记录 ${negativeCount} 条。`,
      trend:
        total >= 2
          ? records[0].position !== "not_appeared"
            ? "近期可见度稳定"
            : "近期可见度下降，建议加强内容布局"
          : "数据不足，建议持续监测",
      recommendations: [
        "补齐该场景 Q&A 内容覆盖",
        "增加权威信源引用",
        negativeCount > 0 ? "关注负面信息并制定应对策略" : "保持现有内容更新频率",
      ],
      generatedAt: now(),
    };

    await confirmDeduct(reportId);

    await logAudit({
      tenantId: session.user.tenantId,
      userId: session.user.id,
      action: "monitor.report.generate",
      resource: "monitor_task",
      resourceId: taskId,
      detail: report.summary,
    });

    revalidatePath(`/monitoring/${taskId}`);
    return { reportId, report };
  } catch (err) {
    await refundDeduct(reportId);
    throw err;
  }
}

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { integrationConfigs } from "@/db/schema";
import { notifyTenantAdmins } from "@/lib/notifications/service";
import { mockPushWebhook } from "@/lib/webhook/mock-push";

const now = () => new Date().toISOString();

export async function dispatchNegativeAlert(input: {
  tenantId: string;
  userId?: string;
  eventId: string;
  summary: string;
  severity: "low" | "medium" | "high";
}) {
  const { tenantId, userId, eventId, summary, severity } = input;
  const title =
    severity === "high" ? "高严重度负面预警" : "负面舆论预警";
  const body = `[${severity}] ${summary}`;

  if (severity === "high" || severity === "medium") {
    await notifyTenantAdmins(tenantId, title, body, "negative_alert");
  }

  const [crmConfig] = await db
    .select({ webhookUrl: integrationConfigs.webhookUrl })
    .from(integrationConfigs)
    .where(
      and(
        eq(integrationConfigs.tenantId, tenantId),
        eq(integrationConfigs.type, "crm")
      )
    )
    .limit(1);

  if (severity === "high" || severity === "medium") {
    const configuredUrl = crmConfig?.webhookUrl?.trim();
    const webhookUrl =
      configuredUrl ||
      `https://hooks.internal/geo/tenants/${tenantId}/negative-alerts`;

    await mockPushWebhook({
      webhookUrl,
      tenantId,
      userId,
      payload: {
        event: "negative_alert",
        tenantId,
        summary,
        severity,
        resourceId: eventId,
        occurredAt: now(),
      },
    });
  }
}

import { logAudit } from "@/lib/audit/log";

export type WebhookPayload = {
  event: string;
  tenantId: string;
  summary: string;
  severity?: string;
  resourceId?: string;
  occurredAt: string;
};

/**
 * 模拟 Webhook 推送：写入审计日志，不对接外部 HTTP。
 * 生产环境可替换为真实 fetch(webhookUrl, ...)。
 */
export async function mockPushWebhook(input: {
  webhookUrl: string;
  tenantId: string;
  userId?: string;
  payload: WebhookPayload;
}) {
  const { webhookUrl, tenantId, userId, payload } = input;

  console.info(
    `[webhook] url=${webhookUrl} event=${payload.event} summary=${payload.summary}`
  );

  await logAudit({
    tenantId,
    userId,
    action: "webhook.negative.push",
    resource: "webhook",
    resourceId: payload.resourceId,
    detail: JSON.stringify({
      url: webhookUrl,
      event: payload.event,
      summary: payload.summary,
      severity: payload.severity,
    }),
  });

  return { delivered: true as const, mode: "queued" as const };
}

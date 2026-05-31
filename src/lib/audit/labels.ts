const AUDIT_ACTION_LABELS: Record<string, string> = {
  "webhook.mock.push": "负面预警 Webhook 推送",
  "webhook.negative.push": "负面预警 Webhook 推送",
  "negative.create": "创建负面事件",
  "negative.status.update": "更新负面事件状态",
  "monitor.task.create": "创建监测任务",
  "monitor.record.create": "录入监测记录",
  "monitor.report.generate": "生成监测汇总报告",
  "integration.create": "创建集成配置",
  "integration.update": "更新集成配置",
  "probe.task.create": "创建收录探测任务",
  "knowledge.upload": "上传知识文档",
  "source.import": "导入信源",
  "hallucination.detect": "幻觉检测",
  "distribution.batch_generate": "批量分发内容",
};

export function formatAuditAction(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

export function formatAuditDetail(detail: string | null): string {
  if (!detail) return "—";
  try {
    const parsed = JSON.parse(detail) as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof parsed.event === "string") parts.push(`事件: ${parsed.event}`);
    if (typeof parsed.summary === "string") parts.push(`摘要: ${parsed.summary}`);
    if (typeof parsed.severity === "string") parts.push(`严重度: ${parsed.severity}`);
    if (typeof parsed.url === "string") {
      parts.push(`目标: ${sanitizeWebhookUrl(parsed.url)}`);
    }
    return parts.length > 0 ? parts.join(" · ") : detail;
  } catch {
    return detail;
  }
}

function sanitizeWebhookUrl(url: string): string {
  if (
    url.startsWith("mock://") ||
    url.includes("demo.example.com") ||
    url.includes("hooks.internal")
  ) {
    return "系统默认 Webhook 通道";
  }
  return url;
}

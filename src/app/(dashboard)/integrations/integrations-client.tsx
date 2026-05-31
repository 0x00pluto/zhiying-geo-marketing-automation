"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Link2, RefreshCw, Webhook } from "lucide-react";
import { toast } from "sonner";
import {
  saveIntegration,
  mockSync,
  type IntegrationType,
} from "@/actions/integrations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type Integration = {
  id: string;
  type: string;
  name: string;
  config: string | null;
  enabled: boolean;
  webhookUrl: string | null;
  updatedAt: string;
};

type SyncLog = {
  id: string;
  integrationId: string;
  status: string;
  message: string | null;
  createdAt: string;
};

const typeLabels: Record<string, string> = {
  crm: "CRM 系统",
  website: "官网 CMS",
  knowledge_api: "知识库 API",
};

const defaultConfigs: Record<IntegrationType, Record<string, string>> = {
  crm: { apiUrl: "", apiKey: "" },
  website: { baseUrl: "", authToken: "" },
  knowledge_api: { endpoint: "", apiKey: "" },
};

function IntegrationConfigForm({
  type,
  integration,
  parsedConfig,
  pending,
  onSave,
  onSync,
}: {
  type: IntegrationType;
  integration?: Integration;
  parsedConfig: Record<string, string>;
  pending: boolean;
  onSave: (
    type: IntegrationType,
    config: Record<string, string>,
    enabled: boolean,
    webhookUrl?: string
  ) => void;
  onSync: (id: string) => void;
}) {
  const [config, setConfig] = useState(parsedConfig);
  const [enabled, setEnabled] = useState(integration?.enabled ?? false);
  const [webhookUrl, setWebhookUrl] = useState(integration?.webhookUrl ?? "");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave(type, config, enabled, type === "crm" ? webhookUrl : undefined);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Link2 className="size-5" />
          {typeLabels[type]} 配置
        </CardTitle>
        <CardDescription>
          连接外部 {typeLabels[type]}，实现数据双向同步
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
          {Object.keys(defaultConfigs[type]).map((key) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={`${type}-${key}`}>{key}</Label>
              <Input
                id={`${type}-${key}`}
                value={config[key] ?? ""}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, [key]: e.target.value }))
                }
                placeholder={`输入 ${key}`}
              />
            </div>
          ))}
          {type === "crm" && (
            <div className="space-y-2">
              <Label htmlFor={`${type}-webhook`}>Webhook URL（负面预警）</Label>
              <Input
                id={`${type}-webhook`}
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-crm.com/webhook/geo-alerts"
              />
            </div>
          )}
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={enabled} onCheckedChange={(v) => setEnabled(v === true)} />
            启用集成
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "保存中..." : "保存配置"}
            </Button>
            {integration && (
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => onSync(integration.id)}
              >
                <RefreshCw className="size-4" />
                立即同步
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function IntegrationsClient({
  integrations: initialIntegrations,
  syncLogs,
}: {
  integrations: Integration[];
  syncLogs: SyncLog[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<IntegrationType>("crm");

  function getIntegration(type: IntegrationType) {
    return initialIntegrations.find((i) => i.type === type);
  }

  function handleSave(
    type: IntegrationType,
    config: Record<string, string>,
    enabled: boolean,
    webhookUrl?: string
  ) {
    startTransition(async () => {
      try {
        const existing = getIntegration(type);
        await saveIntegration({
          id: existing?.id,
          type,
          name: typeLabels[type],
          config,
          enabled,
          webhookUrl,
        });
        toast.success("配置已保存");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  function handleSync(integrationId: string) {
    startTransition(async () => {
      try {
        const result = await mockSync(integrationId);
        toast.success(result.success ? "同步成功" : "同步失败");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "同步失败");
      }
    });
  }

  return (
    <div className="space-y-6">
      <Alert>
        <Webhook className="size-4" />
        <AlertTitle>Webhook 事件推送</AlertTitle>
        <AlertDescription>
          外部系统可通过 Webhook URL 接收负面预警、收录告警等事件推送。配置后可在「CRM 系统」标签页设置回调地址。
        </AlertDescription>
      </Alert>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as IntegrationType)}>
        <TabsList>
          <TabsTrigger value="crm">CRM 系统</TabsTrigger>
          <TabsTrigger value="website">官网 CMS</TabsTrigger>
          <TabsTrigger value="knowledge_api">知识库 API</TabsTrigger>
        </TabsList>

        {(["crm", "website", "knowledge_api"] as IntegrationType[]).map((type) => {
          const integration = getIntegration(type);
          const parsedConfig = integration?.config
            ? (JSON.parse(integration.config) as Record<string, string>)
            : defaultConfigs[type];

          return (
            <TabsContent key={type} value={type}>
              <IntegrationConfigForm
                type={type}
                integration={integration}
                parsedConfig={parsedConfig}
                pending={pending}
                onSave={handleSave}
                onSync={handleSync}
              />
            </TabsContent>
          );
        })}
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle>同步日志</CardTitle>
          <CardDescription>最近的数据同步记录</CardDescription>
        </CardHeader>
        <CardContent>
          {syncLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              暂无同步记录
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>时间</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>消息</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {syncLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("zh-CN")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={log.status === "success" ? "default" : "destructive"}
                      >
                        {log.status === "success" ? "成功" : "失败"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{log.message ?? "—"}</TableCell>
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

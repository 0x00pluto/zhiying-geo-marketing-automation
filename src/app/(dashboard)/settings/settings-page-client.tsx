"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Copy, UserPlus, Webhook, Shield } from "lucide-react";
import { toast } from "sonner";
import { createInvitation } from "@/actions/settings";
import { saveNegativeAlertWebhook } from "@/actions/integrations";
import { useReadOnly } from "@/components/layout/read-only-context";
import type { MemberRow, InvitationRow } from "@/actions/settings";
import { ROLES, type RoleCode } from "@/lib/rbac/permissions";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Badge } from "@/components/ui/badge";

const INVITABLE_ROLES: { code: RoleCode; label: string }[] = [
  { code: ROLES.TENANT_ADMIN, label: "租户管理员" },
  { code: ROLES.STRATEGY_EDITOR, label: "策略编辑" },
  { code: ROLES.CONTENT_EDITOR, label: "内容编辑" },
  { code: ROLES.MONITOR, label: "监测员" },
  { code: ROLES.READONLY, label: "只读" },
];

const ROLE_LABELS: Record<string, string> = Object.fromEntries(
  INVITABLE_ROLES.map((r) => [r.code, r.label])
);

type SettingsPageClientProps = {
  members: MemberRow[];
  invitations: InvitationRow[];
  webhookUrl: string;
};

export function SettingsPageClient({
  members,
  invitations,
  webhookUrl: initialWebhookUrl,
}: SettingsPageClientProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [webhookPending, startWebhookTransition] = useTransition();
  const readOnly = useReadOnly();
  const [email, setEmail] = useState("");
  const [webhookUrl, setWebhookUrl] = useState(initialWebhookUrl);
  const [selectedRoles, setSelectedRoles] = useState<RoleCode[]>([
    ROLES.CONTENT_EDITOR,
  ]);
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null);

  function toggleRole(role: RoleCode) {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  }

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const result = await createInvitation({ email, roles: selectedRoles });
        const fullUrl = `${window.location.origin}${result.inviteUrl}`;
        setLastInviteUrl(fullUrl);
        toast.success("邀请已创建，邀请邮件已发送");
        setEmail("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "邀请失败");
      }
    });
  }

  async function copyInviteUrl(url: string) {
    await navigator.clipboard.writeText(url);
    toast.success("邀请链接已复制");
  }

  function handleSaveWebhook(e: React.FormEvent) {
    e.preventDefault();
    startWebhookTransition(async () => {
      try {
        await saveNegativeAlertWebhook(webhookUrl);
        toast.success("Webhook 已保存");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="管理团队成员与邀请新成员加入"
        actions={
          <Button variant="outline" asChild>
            <Link href="/settings/security">
              <Shield className="size-4" />
              安全设置
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="size-5" />
              邀请成员
            </CardTitle>
            <CardDescription>通过邮件链接邀请成员注册加入</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className="space-y-4">
              <fieldset disabled={readOnly} className="space-y-4 border-0 p-0 m-0 min-w-0">
              <div className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@example.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>角色</Label>
                <div className="space-y-2">
                  {INVITABLE_ROLES.map((role) => (
                    <label
                      key={role.code}
                      className="flex items-center gap-2 text-sm"
                    >
                      <Checkbox
                        checked={selectedRoles.includes(role.code)}
                        onCheckedChange={() => toggleRole(role.code)}
                      />
                      {role.label}
                    </label>
                  ))}
                </div>
              </div>
              <Button type="submit" disabled={pending || selectedRoles.length === 0 || readOnly}>
                {readOnly ? "只读账号不可邀请" : pending ? "发送中..." : "创建邀请"}
              </Button>
              </fieldset>
            </form>
            {lastInviteUrl && (
              <div className="mt-4 rounded-lg border p-3 space-y-2">
                <p className="text-xs text-muted-foreground">最新邀请链接</p>
                <p className="text-xs break-all font-mono">{lastInviteUrl}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyInviteUrl(lastInviteUrl)}
                >
                  <Copy className="size-4" />
                  复制链接
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>待处理邀请</CardTitle>
            <CardDescription>尚未接受的邀请记录</CardDescription>
          </CardHeader>
          <CardContent>
            {invitations.filter((i) => i.status === "pending").length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                暂无待处理邀请
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>邮箱</TableHead>
                    <TableHead>角色</TableHead>
                    <TableHead>过期</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invitations
                    .filter((i) => i.status === "pending")
                    .map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell>{inv.email}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {inv.roles.map((r) => (
                              <Badge key={r} variant="secondary" className="text-xs">
                                {ROLE_LABELS[r] ?? r}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(inv.expiresAt).toLocaleDateString("zh-CN")}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              copyInviteUrl(
                                `${window.location.origin}/invite/${inv.token}`
                              )
                            }
                          >
                            <Copy className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Webhook className="size-5" />
            负面预警 Webhook
          </CardTitle>
          <CardDescription>
            中高严重度负面事件将推送至所配置的 Webhook，并同步发送站内通知给租户管理员
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveWebhook} className="flex flex-wrap gap-3 items-end">
            <fieldset disabled={readOnly} className="flex flex-wrap gap-3 items-end flex-1 border-0 p-0 m-0 min-w-0">
            <div className="space-y-2 flex-1 min-w-[280px]">
              <Label htmlFor="webhook">回调 URL</Label>
              <Input
                id="webhook"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-system.com/webhook/negative-alerts"
              />
            </div>
            <Button type="submit" disabled={webhookPending || readOnly}>
              {readOnly ? "只读账号不可修改" : webhookPending ? "保存中..." : "保存 Webhook"}
            </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>团队成员</CardTitle>
          <CardDescription>当前租户下的所有成员</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>姓名</TableHead>
                <TableHead>邮箱</TableHead>
                <TableHead>角色</TableHead>
                <TableHead>加入时间</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.name}</TableCell>
                  <TableCell>{m.email}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {m.roles.map((r) => (
                        <Badge key={r} variant="outline" className="text-xs">
                          {ROLE_LABELS[r] ?? r}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(m.createdAt).toLocaleDateString("zh-CN")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

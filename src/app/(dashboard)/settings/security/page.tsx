import Link from "next/link";
import { Shield, Smartphone, KeyRound } from "lucide-react";
import { requireTenantSession } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PageHeader } from "@/components/shared/page-header";

export default async function SecuritySettingsPage() {
  await requireTenantSession();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="多因素认证与账户安全策略" actions={
          <Button variant="outline" asChild>
            <Link href="/settings">返回成员设置</Link>
          </Button>
        }
      />

      <Alert>
        <Shield className="size-4" />
        <AlertTitle>多因素认证</AlertTitle>
        <AlertDescription>
          MFA（多因素认证）功能将在后续版本接入 TOTP / 短信验证。
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="size-5" />
              TOTP 验证器
            </CardTitle>
            <CardDescription>使用 Google Authenticator 等应用生成动态验证码</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">状态</span>
              <Badge variant="secondary">未启用</Badge>
            </div>
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              使用验证器 App 扫描二维码
              <br />
              完成绑定后即可启用动态验证码
            </div>
            <Button disabled>启用 TOTP（即将推出）</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-5" />
              短信验证
            </CardTitle>
            <CardDescription>登录时发送短信验证码进行二次确认</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">状态</span>
              <Badge variant="secondary">未启用</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              绑定手机号后，可在敏感操作（成员邀请、积分充值）时要求短信验证。
            </p>
            <Button disabled variant="outline">
              绑定手机号（即将推出）
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>安全策略</CardTitle>
          <CardDescription>租户级安全要求配置</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between py-2 border-b">
              <span>强制 MFA（租户管理员）</span>
              <Badge variant="outline">规划中</Badge>
            </li>
            <li className="flex items-center justify-between py-2 border-b">
              <span>会话超时（30 分钟无操作）</span>
              <Badge variant="outline">已启用</Badge>
            </li>
            <li className="flex items-center justify-between py-2">
              <span>登录 IP 白名单</span>
              <Badge variant="outline">规划中</Badge>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

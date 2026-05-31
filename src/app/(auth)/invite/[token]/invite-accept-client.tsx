"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { acceptInvitation } from "@/actions/settings";
import type { RoleCode } from "@/lib/rbac/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const ROLE_LABELS: Record<string, string> = {
  TENANT_ADMIN: "租户管理员",
  STRATEGY_EDITOR: "策略编辑",
  CONTENT_EDITOR: "内容编辑",
  MONITOR: "监测员",
  READONLY: "只读",
};

type InviteAcceptClientProps = {
  token: string;
  email: string;
  roles: RoleCode[];
  expiresAt: string;
};

export function InviteAcceptClient({
  token,
  email,
  roles,
  expiresAt,
}: InviteAcceptClientProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const result = await acceptInvitation({
          token,
          name: form.get("name") as string,
          password: form.get("password") as string,
        });
        const signInResult = await signIn("credentials", {
          email: result.email,
          password: form.get("password") as string,
          redirect: false,
        });
        if (signInResult?.error) {
          toast.success("注册成功，请登录");
          router.push("/login");
          return;
        }
        toast.success("欢迎加入！");
        router.push("/");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "注册失败");
      }
    });
  }

  return (
    <Card className="w-full max-w-md shadow-lg border-border/60">
      <CardHeader className="text-center space-y-2">
        <CardTitle className="text-xl">接受团队邀请</CardTitle>
        <CardDescription>
          您受邀以 <strong>{email}</strong> 加入团队
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap justify-center gap-1">
          {roles.map((r) => (
            <Badge key={r} variant="secondary">
              {ROLE_LABELS[r] ?? r}
            </Badge>
          ))}
        </div>
        <p className="text-xs text-center text-muted-foreground">
          邀请有效期至 {new Date(expiresAt).toLocaleString("zh-CN")}
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">姓名</Label>
            <Input id="name" name="name" placeholder="您的姓名" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">设置密码</Label>
            <Input
              id="password"
              name="password"
              type="password"
              minLength={6}
              placeholder="至少 6 位"
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "注册中..." : "完成注册并加入"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

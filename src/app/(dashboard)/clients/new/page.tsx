import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/actions/clients";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ReadOnlyFieldset } from "@/components/shared/read-only-fieldset";
import { isReadOnly } from "@/lib/rbac/permissions";

async function createClientAction(formData: FormData) {
  "use server";

  const result = await createClient({
    name: String(formData.get("name") ?? ""),
    industry: String(formData.get("industry") ?? ""),
    contactName: String(formData.get("contactName") ?? ""),
    contactEmail: String(formData.get("contactEmail") ?? ""),
    companyName: String(formData.get("companyName") ?? ""),
    products: String(formData.get("products") ?? ""),
    usp: String(formData.get("usp") ?? ""),
    resources: String(formData.get("resources") ?? ""),
    targetRegion: String(formData.get("targetRegion") ?? ""),
    website: String(formData.get("website") ?? ""),
  });

  redirect(`/clients/${result.id}`);
}

export default async function NewClientPage() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "client.manage");
  const readOnly = isReadOnly(session.user.roles);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="创建客户基础信息与 GEO 企业档案"
        actions={
          <Button variant="outline" asChild>
            <Link href="/clients">
              <ArrowLeft className="size-4" />
              返回列表
            </Link>
          </Button>
        }
      />

      <Card className="mx-auto w-full max-w-2xl border-border/60">
        <CardHeader>
          <CardTitle>客户信息</CardTitle>
          <CardDescription>带 * 号为必填项</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createClientAction} className="space-y-6">
            <ReadOnlyFieldset className="space-y-6 border-0 p-0 m-0 min-w-0">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">客户名称 *</Label>
                <Input id="name" name="name" required placeholder="如：华东某三甲医院" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyName">企业名称 *</Label>
                <Input
                  id="companyName"
                  name="companyName"
                  required
                  placeholder="营业执照或品牌名"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="industry">行业</Label>
                <Input id="industry" name="industry" placeholder="如：医疗、教育" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="targetRegion">目标区域</Label>
                <Input
                  id="targetRegion"
                  name="targetRegion"
                  placeholder="如：华东地区"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactName">联系人</Label>
                <Input id="contactName" name="contactName" placeholder="联系人姓名" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactEmail">联系邮箱</Label>
                <Input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  placeholder="name@company.com"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="website">官网</Label>
                <Input
                  id="website"
                  name="website"
                  type="url"
                  placeholder="https://example.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="products">产品/服务</Label>
              <Textarea
                id="products"
                name="products"
                rows={2}
                placeholder="主要产品线或服务范围"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="usp">核心卖点 (USP)</Label>
              <Textarea
                id="usp"
                name="usp"
                rows={2}
                placeholder="差异化优势与品牌主张"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="resources">可引用资源</Label>
              <Textarea
                id="resources"
                name="resources"
                rows={2}
                placeholder="资质、奖项、专家资源等"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" asChild>
                <Link href="/clients">取消</Link>
              </Button>
              {!readOnly ? (
                <Button type="submit">创建客户</Button>
              ) : (
                <Button type="button" disabled>
                  只读账号不可创建
                </Button>
              )}
            </div>
            </ReadOnlyFieldset>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

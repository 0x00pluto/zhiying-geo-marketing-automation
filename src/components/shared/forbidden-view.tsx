import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";

type ForbiddenViewProps = {
  title?: string;
  description?: string;
};

export function ForbiddenView({
  title = "无权访问",
  description = "当前账号没有查看此页面的权限。如需开通，请联系租户管理员。",
}: ForbiddenViewProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border bg-card px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-muted">
        <ShieldOff className="size-7 text-muted-foreground" />
      </div>
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      </div>
      <Button variant="outline" asChild>
        <Link href="/">返回工作台</Link>
      </Button>
    </div>
  );
}

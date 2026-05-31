import { listAuditLogs } from "@/actions/audit";
import { ForbiddenView } from "@/components/shared/forbidden-view";
import { PageHeader } from "@/components/shared/page-header";
import { requireTenantSession } from "@/lib/auth/session";
import { can } from "@/lib/rbac/permissions";
import { AuditLogClient } from "./audit-client";

export default async function AuditPage() {
  const session = await requireTenantSession();
  if (!can(session.user.roles, "audit.view")) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader description="查看系统操作记录与安全审计轨迹" />
        <ForbiddenView description="审计日志仅对审计管理员或安全管理员开放。当前账号无权查看。" />
      </div>
    );
  }

  const logs = await listAuditLogs();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="查看系统操作记录与安全审计轨迹" />
      <AuditLogClient initialLogs={logs} />
    </div>
  );
}

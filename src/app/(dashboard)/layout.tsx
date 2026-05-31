import { eq } from "drizzle-orm";
import { requireTenantSession } from "@/lib/auth/session";
import { db } from "@/db";
import { tenants } from "@/db/schema";
import { AppShell } from "@/components/layout/app-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireTenantSession();
  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, session.user.tenantId))
    .limit(1);

  return (
    <AppShell
      userName={session.user.name}
      tenantName={tenant?.name}
      roles={session.user.roles}
    >
      {children}
    </AppShell>
  );
}

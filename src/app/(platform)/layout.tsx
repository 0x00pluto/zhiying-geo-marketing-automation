import { requirePlatformSession } from "@/lib/auth/session";
import { PlatformShell } from "@/components/layout/platform-shell";

export default async function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requirePlatformSession();

  return (
    <PlatformShell userName={session.user.name}>{children}</PlatformShell>
  );
}

import Link from "next/link";
import {
  listMembers,
  listInvitations,
} from "@/actions/settings";
import { getNegativeAlertWebhook } from "@/actions/integrations";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { SettingsPageClient } from "./settings-page-client";

export default async function SettingsPage() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "member.manage");

  const [members, invitations, webhookUrl] = await Promise.all([
    listMembers(),
    listInvitations(),
    getNegativeAlertWebhook(),
  ]);

  return (
    <SettingsPageClient
      members={members}
      invitations={invitations}
      webhookUrl={webhookUrl}
    />
  );
}

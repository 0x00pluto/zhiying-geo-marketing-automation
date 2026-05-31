import { listChannels } from "@/actions/media";
import { requireTenantSession } from "@/lib/auth/session";
import { can } from "@/lib/rbac/permissions";
import { MediaPageClient } from "./media-page-client";

export default async function MediaPage() {
  const session = await requireTenantSession();
  const channels = await listChannels();
  const canManage = can(session.user.roles, "media.manage");

  return <MediaPageClient channels={channels} canManage={canManage} />;
}

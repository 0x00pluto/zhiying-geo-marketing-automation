import { notFound } from "next/navigation";
import { getContent } from "@/actions/contents";
import { ContentEditor } from "./content-editor";
import { requireTenantSession } from "@/lib/auth/session";
import { can } from "@/lib/rbac/permissions";

export default async function ContentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireTenantSession();

  let data;
  try {
    data = await getContent(id);
  } catch {
    notFound();
  }

  const { content, versions, structureCheck } = data;

  return (
    <ContentEditor
      contentId={content.id}
      type={content.type}
      title={content.title}
      body={content.body}
      status={content.status}
      version={content.version}
      structureCheck={structureCheck}
      versions={versions}
      canReview={can(session.user.roles, "content.generate")}
    />
  );
}

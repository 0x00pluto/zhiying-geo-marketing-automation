import { notFound } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { contents } from "@/db/schema";
import { listChannelsForContent } from "@/actions/media";
import { requireTenantSession } from "@/lib/auth/session";
import { ContentPublishClient } from "./publish-client";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ContentPublishPage({ params }: PageProps) {
  const { id } = await params;
  const session = await requireTenantSession();

  const [content] = await db
    .select()
    .from(contents)
    .where(
      and(eq(contents.id, id), eq(contents.tenantId, session.user.tenantId))
    )
    .limit(1);

  if (!content) notFound();

  const channels = await listChannelsForContent(content.id);

  let savedChannelKeys: string[] = [];
  if (content.suggestedChannelIds) {
    try {
      const parsed = JSON.parse(content.suggestedChannelIds) as Array<{
        id: string;
        source: string;
      }>;
      savedChannelKeys = parsed.map((c) => `${c.source}:${c.id}`);
    } catch {
      savedChannelKeys = [];
    }
  }

  return (
    <ContentPublishClient
      contentId={content.id}
      title={content.title}
      body={content.body}
      channels={channels}
      initialSavedChannelKeys={savedChannelKeys}
    />
  );
}

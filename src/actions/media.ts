"use server";

import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  mediaChannels,
  tenantMediaChannels,
  contents,
  clientProfiles,
} from "@/db/schema";
import {
  requireTenantSession,
  requireWritableTenantSession,
} from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import {
  formatContentForCopy,
  type CopyFormat,
} from "@/lib/media/format-content";

export type ChannelItem = {
  id: string;
  name: string;
  category: string;
  region: string | null;
  formatGuide: string | null;
  source: "preset" | "tenant";
  recommended?: boolean;
};

function markRecommended(
  channels: ChannelItem[],
  contentType: string,
  targetRegion?: string | null
): ChannelItem[] {
  const preferredCategories =
    contentType === "news"
      ? ["官媒", "行业媒体"]
      : ["自媒体", "行业媒体"];

  return channels.map((ch) => {
    const categoryMatch = preferredCategories.includes(ch.category);
    const regionMatch =
      !targetRegion ||
      !ch.region ||
      ch.region.includes(targetRegion) ||
      targetRegion.includes(ch.region);
    return {
      ...ch,
      recommended: categoryMatch && regionMatch,
    };
  });
}

export async function listChannelsForContent(contentId: string): Promise<ChannelItem[]> {
  const session = await requireTenantSession();

  const [content] = await db
    .select({
      type: contents.type,
      clientId: contents.clientId,
    })
    .from(contents)
    .where(
      and(
        eq(contents.id, contentId),
        eq(contents.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!content) throw new Error("内容不存在");

  const [profile] = await db
    .select({ targetRegion: clientProfiles.targetRegion })
    .from(clientProfiles)
    .where(
      and(
        eq(clientProfiles.clientId, content.clientId),
        eq(clientProfiles.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  const channels = await listChannels();
  return markRecommended(channels, content.type, profile?.targetRegion);
}

export async function listChannels(): Promise<ChannelItem[]> {
  const session = await requireTenantSession();

  const presets = await db.select().from(mediaChannels);
  const tenantChannels = await db
    .select()
    .from(tenantMediaChannels)
    .where(eq(tenantMediaChannels.tenantId, session.user.tenantId));

  return [
    ...presets.map((ch) => ({
      id: ch.id,
      name: ch.name,
      category: ch.category,
      region: ch.region,
      formatGuide: ch.formatGuide,
      source: "preset" as const,
    })),
    ...tenantChannels.map((ch) => ({
      id: ch.id,
      name: ch.name,
      category: ch.category,
      region: ch.region,
      formatGuide: ch.formatGuide,
      source: "tenant" as const,
    })),
  ];
}

export async function createTenantChannel(data: {
  name: string;
  category: string;
  region?: string;
  formatGuide?: string;
}) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "media.manage");

  if (!data.name.trim()) {
    throw new Error("媒体名称不能为空");
  }

  await db.insert(tenantMediaChannels).values({
    id: crypto.randomUUID(),
    tenantId: session.user.tenantId,
    name: data.name.trim(),
    category: data.category.trim() || "自定义",
    region: data.region?.trim() || null,
    formatGuide: data.formatGuide?.trim() || null,
    createdAt: new Date().toISOString(),
  });

  revalidatePath("/media");
  revalidatePath("/contents");
}

export async function copyContentFormatted(
  contentId: string,
  channelId: string,
  channelSource: "preset" | "tenant",
  format: CopyFormat
): Promise<string> {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "content.export");

  const [content] = await db
    .select()
    .from(contents)
    .where(
      and(
        eq(contents.id, contentId),
        eq(contents.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!content) {
    throw new Error("内容不存在");
  }

  if (channelSource === "preset") {
    const [channel] = await db
      .select()
      .from(mediaChannels)
      .where(eq(mediaChannels.id, channelId))
      .limit(1);
    if (!channel) throw new Error("媒体渠道不存在");
  } else {
    const [channel] = await db
      .select()
      .from(tenantMediaChannels)
      .where(
        and(
          eq(tenantMediaChannels.id, channelId),
          eq(tenantMediaChannels.tenantId, session.user.tenantId)
        )
      )
      .limit(1);
    if (!channel) throw new Error("媒体渠道不存在");
  }

  return formatContentForCopy(content.title, content.body, format);
}

export async function saveContentSuggestedChannels(
  contentId: string,
  channels: Array<{ id: string; source: "preset" | "tenant" }>
) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "content.export");

  await db
    .update(contents)
    .set({
      suggestedChannelIds: JSON.stringify(channels),
      updatedAt: new Date().toISOString(),
    })
    .where(
      and(
        eq(contents.id, contentId),
        eq(contents.tenantId, session.user.tenantId)
      )
    );

  revalidatePath(`/contents/${contentId}/publish`);
}

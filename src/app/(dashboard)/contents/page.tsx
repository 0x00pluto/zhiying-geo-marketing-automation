import {
  listContents,
  listCampaignsForContent,
  listLockedStrategiesForContent,
} from "@/actions/contents";
import { PageHeader } from "@/components/shared/page-header";
import { ContentsListClient } from "./contents-list-client";
import { ContentsGeneratePanel } from "./contents-generate-panel";

export default async function ContentsPage() {
  const [contents, campaigns, lockedStrategies] = await Promise.all([
    listContents(),
    listCampaignsForContent(),
    listLockedStrategiesForContent(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="Q&A 与新闻稿管理，支持结构校验、版本留存与状态流转" />
      <ContentsGeneratePanel
        campaigns={campaigns.map((c) => ({
          id: c.id,
          name: c.name,
          clientId: c.clientId,
        }))}
        lockedStrategies={lockedStrategies}
      />
      <ContentsListClient initialContents={contents} />
    </div>
  );
}

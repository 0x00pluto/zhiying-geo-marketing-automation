import Link from "next/link";
import { Suspense } from "react";
import { listCampaigns } from "@/actions/campaigns";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CampaignsTable } from "./campaigns-table";

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const { archived } = await searchParams;
  const showArchived = archived === "1";
  const campaigns = await listCampaigns({ includeArchived: showArchived });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="基于 GEO 报告制定并跟踪营销推广方向"
        actions={
          <Button variant="outline" asChild>
            <Link href="/reports">从报告创建</Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>目标列表</CardTitle>
          <CardDescription>
            {showArchived
              ? `共 ${campaigns.length} 个营销目标（含已归档）`
              : `共 ${campaigns.length} 个进行中的营销目标`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={null}>
            <CampaignsTable campaigns={campaigns} showArchived={showArchived} />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

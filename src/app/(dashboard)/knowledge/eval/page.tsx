import Link from "next/link";
import { mockEvalMetrics } from "@/actions/knowledge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { KnowledgeEvalDashboard } from "./eval-client";

export default async function KnowledgeEvalPage() {
  const metrics = await mockEvalMetrics();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="知识库检索质量评估与 RAG 效果监测"
        actions={
          <Button variant="outline" asChild>
            <Link href="/knowledge">返回知识库</Link>
          </Button>
        }
      />
      <KnowledgeEvalDashboard data={metrics} />
    </div>
  );
}

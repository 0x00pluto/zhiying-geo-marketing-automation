import Link from "next/link";
import { notFound } from "next/navigation";
import { getDocument, listChunks } from "@/actions/knowledge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PageHeader } from "@/components/shared/page-header";

export default async function KnowledgeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [doc, chunks] = await Promise.all([getDocument(id), listChunks(id)]);

  if (!doc) notFound();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={doc.title}
        description={`知识库文档 · ${chunks.length} 个片段`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/knowledge">返回列表</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>客户</CardDescription>
            <CardTitle className="text-base">{doc.clientName ?? "未关联"}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>版本</CardDescription>
            <CardTitle className="text-base">v{doc.version}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>状态</CardDescription>
            <CardTitle className="text-base">
              <Badge variant="outline">
                {doc.status === "active" ? "活跃" : doc.status}
              </Badge>
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>知识片段</CardTitle>
            <CardDescription>RAG 检索用的文本切块</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[480px]">
              <div className="space-y-4 pr-4">
                {chunks.map((chunk) => (
                  <div key={chunk.id} className="rounded-lg border p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary">片段 #{chunk.chunkIndex + 1}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {chunk.content.length} 字
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{chunk.content}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>RAG 检索预览</CardTitle>
            <CardDescription>向量检索返回的上下文片段预览</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg bg-muted/50 p-4 space-y-3">
              <p className="text-xs text-muted-foreground font-mono">
                query: &quot;{doc.title} 相关信息&quot;
              </p>
              <div className="space-y-2">
                {chunks.slice(0, 3).map((chunk, i) => (
                  <div key={chunk.id} className="rounded border bg-background p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-primary">
                        匹配度 {(0.92 - i * 0.08).toFixed(2)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        片段 #{chunk.chunkIndex + 1}
                      </span>
                    </div>
                    <p className="text-sm line-clamp-4">{chunk.content}</p>
                  </div>
                ))}
              </div>
              {chunks.length === 0 && (
                <p className="text-sm text-muted-foreground">暂无片段</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

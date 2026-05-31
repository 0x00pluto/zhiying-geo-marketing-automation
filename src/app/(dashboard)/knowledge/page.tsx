import Link from "next/link";
import { listDocuments } from "@/actions/knowledge";
import { listClients } from "@/actions/clients";
import { listCampaignsForDistribution } from "@/actions/distribution";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/shared/page-header";
import {
  KnowledgeUploadForm,
  BatchGeneratePanel,
  DocLink,
} from "./knowledge-client";

export default async function KnowledgePage() {
  const [documents, clients, campaigns] = await Promise.all([
    listDocuments(),
    listClients(),
    listCampaignsForDistribution(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="管理 RAG 知识文档与内容片段"
        actions={
          <Button variant="outline" asChild>
            <Link href="/knowledge/eval">RAG 评估</Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>文档列表</CardTitle>
              <CardDescription>共 {documents.length} 篇文档</CardDescription>
            </CardHeader>
            <CardContent>
              {documents.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  暂无文档，请上传第一篇
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>标题</TableHead>
                      <TableHead>客户</TableHead>
                      <TableHead>版本</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>更新时间</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell className="font-medium">{doc.title}</TableCell>
                        <TableCell>{doc.clientName ?? "—"}</TableCell>
                        <TableCell>v{doc.version}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {doc.status === "active" ? "活跃" : doc.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(doc.updatedAt).toLocaleString("zh-CN")}
                        </TableCell>
                        <TableCell className="text-right">
                          <DocLink id={doc.id} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <BatchGeneratePanel
            documents={documents.map((d) => ({ id: d.id, title: d.title }))}
            campaigns={campaigns}
          />
        </div>

        <KnowledgeUploadForm
          clients={clients.map((c) => ({ id: c.id, name: c.name }))}
        />
      </div>
    </div>
  );
}

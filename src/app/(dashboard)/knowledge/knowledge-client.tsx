"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Upload, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { uploadDocument } from "@/actions/knowledge";
import { batchGenerateDraftsFromKnowledge } from "@/actions/distribution";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

type ClientOption = { id: string; name: string };
type CampaignOption = { id: string; name: string; clientName: string };
type DocumentOption = { id: string; title: string };

export function KnowledgeUploadForm({ clients }: { clients: ClientOption[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [clientId, setClientId] = useState<string>("none");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const result = await uploadDocument({
          title,
          content,
          clientId: clientId === "none" ? undefined : clientId,
        });
        toast.success(`文档已上传，切分为 ${result.chunkCount} 个片段`);
        setTitle("");
        setContent("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "上传失败");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="size-5" />
          上传文档
        </CardTitle>
        <CardDescription>粘贴文本内容，自动切分为 RAG 知识片段</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">文档标题</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="企业 FAQ / 产品手册"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>关联客户（可选）</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">不关联</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="content">文档内容</Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="粘贴文档全文..."
              rows={8}
              required
            />
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "上传中..." : "上传并切分"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function BatchGeneratePanel({
  documents,
  campaigns,
}: {
  documents: DocumentOption[];
  campaigns: CampaignOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [campaignId, setCampaignId] = useState(campaigns[0]?.id ?? "");

  function toggleDoc(id: string) {
    setSelectedDocs((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  }

  function handleGenerate() {
    if (!campaignId || selectedDocs.length === 0) {
      toast.error("请选择文档和营销目标");
      return;
    }
    startTransition(async () => {
      try {
        const result = await batchGenerateDraftsFromKnowledge({
          documentIds: selectedDocs,
          campaignId,
        });
        toast.success(`已生成 ${result.count} 篇内容草稿`);
        router.push("/contents");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "生成失败");
      }
    });
  }

  if (documents.length === 0 || campaigns.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="size-5" />
          批量生成内容
        </CardTitle>
        <CardDescription>基于知识库文档批量生成 Q&A 草稿</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>营销目标</Label>
          <Select value={campaignId} onValueChange={setCampaignId}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {campaigns.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}（{c.clientName}）
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>选择文档</Label>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {documents.map((doc) => (
              <label key={doc.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={selectedDocs.includes(doc.id)}
                  onCheckedChange={() => toggleDoc(doc.id)}
                />
                {doc.title}
              </label>
            ))}
          </div>
        </div>
        <Button onClick={handleGenerate} disabled={pending}>
          {pending ? "生成中..." : "批量生成草稿"}
        </Button>
      </CardContent>
    </Card>
  );
}

export function DocLink({ id }: { id: string }) {
  return (
    <Button variant="ghost" size="sm" asChild>
      <Link href={`/knowledge/${id}`}>查看片段</Link>
    </Button>
  );
}

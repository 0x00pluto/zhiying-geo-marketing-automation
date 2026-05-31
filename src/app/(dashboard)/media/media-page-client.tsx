"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Plus } from "lucide-react";
import { toast } from "sonner";
import { createTenantChannel } from "@/actions/media";
import { useReadOnly } from "@/components/layout/read-only-context";
import type { ChannelItem } from "@/actions/media";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CATEGORIES = ["自媒体", "官媒", "行业媒体", "自定义"];

type MediaPageClientProps = {
  channels: ChannelItem[];
  canManage: boolean;
};

export function MediaPageClient({ channels, canManage }: MediaPageClientProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const readOnly = useReadOnly();
  const [guideOpen, setGuideOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [category, setCategory] = useState("自定义");
  const [selectedChannel, setSelectedChannel] = useState<ChannelItem | null>(
    null
  );

  function openGuide(channel: ChannelItem) {
    setSelectedChannel(channel);
    setGuideOpen(true);
  }

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await createTenantChannel({
          name: form.get("name") as string,
          category,
          region: (form.get("region") as string) || undefined,
          formatGuide: (form.get("formatGuide") as string) || undefined,
        });
        toast.success("自定义媒体已添加");
        setCreateOpen(false);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "添加失败");
      }
    });
  }

  const presets = channels.filter((c) => c.source === "preset");
  const custom = channels.filter((c) => c.source === "tenant");

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="浏览预置媒体库，维护租户自定义渠道，查看发布格式指南"
        actions={
          canManage && !readOnly ? (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="size-4" />
                  新增自定义媒体
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>新增自定义媒体</DialogTitle>
                  <DialogDescription>
                  为本租户添加区域或行业专属媒体渠道
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">媒体名称</Label>
                  <Input id="name" name="name" placeholder="如：XX 日报" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">分类</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region">地域标签</Label>
                  <Input id="region" name="region" placeholder="如：华东" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="formatGuide">格式指南</Label>
                  <Textarea
                    id="formatGuide"
                    name="formatGuide"
                    placeholder="字数限制、标题规范、配图建议等"
                    rows={3}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={pending}>
                  {pending ? "保存中..." : "保存"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          ) : null
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>预置媒体库</CardTitle>
          <CardDescription>平台预置的常用发布渠道</CardDescription>
        </CardHeader>
        <CardContent>
          <ChannelTable channels={presets} onGuide={openGuide} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>租户自定义媒体</CardTitle>
          <CardDescription>仅本租户成员可见</CardDescription>
        </CardHeader>
        <CardContent>
          {custom.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              暂无自定义媒体，点击右上角新增
            </p>
          ) : (
            <ChannelTable channels={custom} onGuide={openGuide} />
          )}
        </CardContent>
      </Card>

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="size-5" />
              {selectedChannel?.name} · 发布指南
            </DialogTitle>
            <DialogDescription>
              {selectedChannel?.category}
              {selectedChannel?.region ? ` · ${selectedChannel.region}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg bg-muted/50 p-4 text-sm whitespace-pre-wrap">
            {selectedChannel?.formatGuide ||
              "暂无格式指南，请按渠道后台要求调整内容。"}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ChannelTable({
  channels,
  onGuide,
}: {
  channels: ChannelItem[];
  onGuide: (channel: ChannelItem) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>名称</TableHead>
          <TableHead>分类</TableHead>
          <TableHead>地域</TableHead>
          <TableHead>来源</TableHead>
          <TableHead className="text-right">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {channels.map((ch) => (
          <TableRow key={`${ch.source}-${ch.id}`}>
            <TableCell className="font-medium">{ch.name}</TableCell>
            <TableCell>{ch.category}</TableCell>
            <TableCell>{ch.region || "—"}</TableCell>
            <TableCell>
              <Badge variant={ch.source === "preset" ? "secondary" : "outline"}>
                {ch.source === "preset" ? "预置" : "自定义"}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <Button variant="ghost" size="sm" onClick={() => onGuide(ch)}>
                发布指南
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

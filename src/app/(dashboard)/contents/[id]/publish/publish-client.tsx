"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { copyContentFormatted, saveContentSuggestedChannels } from "@/actions/media";
import { markAsExported } from "@/actions/contents";
import type { ChannelItem } from "@/actions/media";
import type { CopyFormat } from "@/lib/media/format-content";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";

import { useReadOnly } from "@/components/layout/read-only-context";

type ContentPublishClientProps = {
  contentId: string;
  title: string;
  body: string;
  channels: ChannelItem[];
  initialSavedChannelKeys: string[];
};

export function ContentPublishClient({
  contentId,
  title,
  body,
  channels,
  initialSavedChannelKeys,
}: ContentPublishClientProps) {
  const readOnly = useReadOnly();
  const [selected, setSelected] = useState<ChannelItem | null>(null);
  const [markedKeys, setMarkedKeys] = useState<Set<string>>(
    () => new Set(initialSavedChannelKeys)
  );
  const [preview, setPreview] = useState("");
  const [previewFormat, setPreviewFormat] = useState<CopyFormat>("markdown");
  const [pending, startTransition] = useTransition();
  const [copied, setCopied] = useState<CopyFormat | null>(null);

  function channelKey(ch: ChannelItem) {
    return `${ch.source}:${ch.id}`;
  }

  function toggleMarked(channel: ChannelItem) {
    if (readOnly) return;
    const key = channelKey(channel);
    setMarkedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function handleSaveSuggested() {
    const payload = channels
      .filter((ch) => markedKeys.has(channelKey(ch)))
      .map((ch) => ({ id: ch.id, source: ch.source }));
    startTransition(async () => {
      try {
        await saveContentSuggestedChannels(contentId, payload);
        toast.success("建议发布渠道已保存");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  function selectChannel(channel: ChannelItem) {
    setSelected(channel);
    loadPreview(channel, previewFormat);
  }

  function loadPreview(channel: ChannelItem, format: CopyFormat) {
    startTransition(async () => {
      try {
        const text = await copyContentFormatted(
          contentId,
          channel.id,
          channel.source,
          format
        );
        setPreview(text);
        setPreviewFormat(format);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "预览失败");
      }
    });
  }

  async function handleCopy(format: CopyFormat) {
    if (!selected) {
      toast.error("请先选择发布渠道");
      return;
    }
    startTransition(async () => {
      try {
        const text = await copyContentFormatted(
          contentId,
          selected.id,
          selected.source,
          format
        );
        await navigator.clipboard.writeText(text);
        await markAsExported(contentId);
        setCopied(format);
        toast.success(`已复制 ${formatLabel(format)} 格式，并标记为已导出`);
        setTimeout(() => setCopied(null), 2000);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "复制失败");
      }
    });
  }

  const grouped = channels.reduce(
    (acc, ch) => {
      if (!acc[ch.category]) acc[ch.category] = [];
      acc[ch.category].push(ch);
      return acc;
    },
    {} as Record<string, ChannelItem[]>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/contents">
            <ArrowLeft className="size-4" />
            返回内容列表
          </Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">选择发布渠道</h1>
        <p className="text-sm text-muted-foreground mt-1">{title}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>渠道选择</CardTitle>
            <CardDescription>按分类浏览并选择目标媒体</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category}>
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  {category}
                </p>
                <div className="flex flex-wrap gap-2">
                  {items.map((ch) => (
                    <div key={`${ch.source}-${ch.id}`} className="flex items-center gap-2">
                      <Button
                        variant={
                          selected?.id === ch.id && selected?.source === ch.source
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() => selectChannel(ch)}
                      >
                        {ch.name}
                        {ch.recommended && (
                          <Badge className="ml-1 text-xs">推荐</Badge>
                        )}
                        {ch.region && (
                          <Badge variant="secondary" className="ml-1 text-xs">
                            {ch.region}
                          </Badge>
                        )}
                      </Button>
                      {!readOnly && (
                        <Button
                          type="button"
                          size="sm"
                          variant={markedKeys.has(channelKey(ch)) ? "secondary" : "ghost"}
                          onClick={() => toggleMarked(ch)}
                        >
                          {markedKeys.has(channelKey(ch)) ? "已标记" : "标记渠道"}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {!readOnly && (
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => void handleSaveSuggested()}
              >
                保存建议发布渠道（{markedKeys.size}）
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>排版预览</CardTitle>
            <CardDescription>
              {selected
                ? `目标：${selected.name}`
                : "选择渠道后可预览格式化内容"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tabs
              value={previewFormat}
              onValueChange={(v) => {
                if (selected) loadPreview(selected, v as CopyFormat);
              }}
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="markdown">Markdown</TabsTrigger>
                <TabsTrigger value="html">HTML</TabsTrigger>
                <TabsTrigger value="plain">纯文本</TabsTrigger>
              </TabsList>
              <TabsContent value={previewFormat}>
                <ScrollArea className="h-64 rounded-md border bg-muted/30 p-3">
                  <pre className="text-xs whitespace-pre-wrap font-mono">
                    {preview || body}
                  </pre>
                </ScrollArea>
              </TabsContent>
            </Tabs>

            <div className="flex flex-wrap gap-2">
              {(["markdown", "html", "plain"] as CopyFormat[]).map((fmt) => (
                <Button
                  key={fmt}
                  variant="secondary"
                  size="sm"
                  disabled={!selected || pending || readOnly}
                  onClick={() => handleCopy(fmt)}
                >
                  {copied === fmt ? (
                    <Check className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                  复制 {formatLabel(fmt)}
                </Button>
              ))}
            </div>

            {selected?.formatGuide && (
              <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                <p className="font-medium text-foreground mb-1">格式指南</p>
                {selected.formatGuide}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function formatLabel(format: CopyFormat): string {
  const labels: Record<CopyFormat, string> = {
    markdown: "Markdown",
    html: "HTML",
    plain: "纯文本",
  };
  return labels[format];
}

"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { uploadClientAttachment } from "@/actions/clients";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useReadOnly } from "@/components/layout/read-only-context";

type AttachmentRow = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: string;
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ClientAttachmentsPanel({
  clientId,
  attachments,
}: {
  clientId: string;
  attachments: AttachmentRow[];
}) {
  const router = useRouter();
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();

  function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      try {
        await uploadClientAttachment(clientId, formData);
        toast.success("附件已上传");
        form.reset();
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "上传失败");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">企业资料附件</CardTitle>
        <CardDescription>
          支持 PDF、Word、PNG、JPG（单文件最大 10MB）
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!readOnly && (
          <form onSubmit={handleUpload} className="flex flex-wrap items-end gap-3">
            <div className="space-y-2 flex-1 min-w-[200px]">
              <Label htmlFor="attachment">上传文件</Label>
              <Input
                id="attachment"
                name="file"
                type="file"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp"
                required
              />
            </div>
            <Button type="submit" disabled={pending}>
              <Upload className="size-4" />
              {pending ? "上传中..." : "上传附件"}
            </Button>
          </form>
        )}
        {attachments.length === 0 ? (
          <p className="text-sm text-muted-foreground">暂无附件</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {attachments.map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <span>{file.fileName}</span>
                <span className="text-xs text-muted-foreground">
                  {formatSize(file.size)} ·{" "}
                  {new Date(file.createdAt).toLocaleString("zh-CN")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

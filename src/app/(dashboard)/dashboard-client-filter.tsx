"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type ClientOption = { id: string; name: string };

export function DashboardClientFilter({
  clients,
  selectedClientId,
}: {
  clients: ClientOption[];
  selectedClientId?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function onChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") params.delete("clientId");
    else params.set("clientId", value);
    router.push(`/?${params.toString()}`);
  }

  if (clients.length <= 1) return null;

  return (
    <div className="flex items-center gap-3">
      <Label className="text-sm text-muted-foreground shrink-0">
        客户工作区
      </Label>
      <Select
        value={selectedClientId ?? "all"}
        onValueChange={onChange}
      >
        <SelectTrigger className="w-[220px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">全部客户</SelectItem>
          {clients.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

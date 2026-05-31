"use client";

import { useState } from "react";
import { estimateCreditCost } from "@/actions/credits";
import type { CreditOperation } from "@/lib/credits/operations";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CreditInsufficientAlert } from "./credit-insufficient-alert";
import { CreditInsufficientError } from "@/lib/credits/errors";

type PendingAction = {
  operation: CreditOperation;
  quantity?: number;
  label: string;
  run: () => Promise<void>;
};

export function useCreditConfirm() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [estimate, setEstimate] = useState<{
    cost: number;
    balance: number;
    ok: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function confirmCreditAction(action: PendingAction) {
    setPending(action);
    setError(null);
    setLoading(true);
    setOpen(true);
    try {
      const result = await estimateCreditCost(
        action.operation,
        action.quantity ?? 1
      );
      setEstimate({
        cost: result.cost,
        balance: result.balance,
        ok: result.ok,
      });
    } catch (e) {
      setError(e);
      setEstimate(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!pending || !estimate?.ok) return;
    setConfirming(true);
    setError(null);
    try {
      await pending.run();
      setOpen(false);
      setPending(null);
      setEstimate(null);
    } catch (e) {
      setError(e);
    } finally {
      setConfirming(false);
    }
  }

  const dialog = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>确认扣点</DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-3 pt-2">
              {loading ? (
                <p className="text-sm text-muted-foreground">正在计算本次消耗…</p>
              ) : error ? (
                <CreditInsufficientAlert error={error} />
              ) : estimate ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    {pending?.label ?? "本次操作"}将消耗{" "}
                    <strong className="text-foreground">{estimate.cost}</strong>{" "}
                    积分，当前余额{" "}
                    <strong className="text-foreground">{estimate.balance}</strong>{" "}
                    点。
                  </p>
                  {!estimate.ok && (
                    <CreditInsufficientAlert
                      error={
                        new CreditInsufficientError(
                          pending?.operation ?? "",
                          estimate.cost,
                          estimate.balance
                        )
                      }
                    />
                  )}
                </>
              ) : null}
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={confirming}>
            取消
          </Button>
          <Button
            disabled={loading || confirming || !estimate?.ok}
            onClick={() => void handleConfirm()}
          >
            {confirming ? "执行中..." : "确认并继续"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return { confirmCreditAction, creditDialog: dialog };
}

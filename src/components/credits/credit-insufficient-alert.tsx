"use client";

import Link from "next/link";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  isCreditInsufficientError,
  parseCreditErrorMessage,
} from "@/lib/credits/errors";

type CreditInsufficientAlertProps = {
  error: unknown;
};

export function CreditInsufficientAlert({ error }: CreditInsufficientAlertProps) {
  let cost: number | undefined;
  let balance: number | undefined;

  if (isCreditInsufficientError(error)) {
    cost = error.cost;
    balance = error.balance;
  } else if (error instanceof Error) {
    const parsed = parseCreditErrorMessage(error.message);
    if (parsed) {
      cost = parsed.cost;
      balance = parsed.balance;
    }
  }

  return (
    <Alert variant="destructive">
      <AlertTitle>积分不足，操作已拦截</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>
          {cost != null && balance != null
            ? `本次需要 ${cost} 点，当前余额 ${balance} 点。`
            : "当前积分余额不足以完成此操作。"}
        </p>
        <p className="text-sm">
          请联系平台管理员续费，或在「积分中心」查看消耗明细。
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href="/credits">前往积分中心</Link>
        </Button>
      </AlertDescription>
    </Alert>
  );
}

export function showCreditErrorToast(error: unknown, toast: {
  error: (msg: string) => void;
}) {
  if (isCreditInsufficientError(error)) {
    toast.error(
      `积分不足：需要 ${error.cost} 点，当前 ${error.balance} 点。请前往积分中心查看续费方式。`
    );
    return;
  }
  if (error instanceof Error) {
    const parsed = parseCreditErrorMessage(error.message);
    if (parsed) {
      toast.error(
        `积分不足：需要 ${parsed.cost} 点，当前 ${parsed.balance} 点。请前往积分中心查看续费方式。`
      );
      return;
    }
    toast.error(error.message);
    return;
  }
  toast.error("操作失败");
}

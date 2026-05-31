export class CreditInsufficientError extends Error {
  readonly cost: number;
  readonly balance: number;
  readonly operation: string;

  constructor(operation: string, cost: number, balance: number) {
    super(`积分不足：本次需要 ${cost} 点，当前余额 ${balance} 点`);
    this.name = "CreditInsufficientError";
    this.operation = operation;
    this.cost = cost;
    this.balance = balance;
  }
}

export function isCreditInsufficientError(
  error: unknown
): error is CreditInsufficientError {
  return error instanceof CreditInsufficientError;
}

export function parseCreditErrorMessage(message: string) {
  const match = message.match(/需要 (\d+) 点，当前余额 (\d+) 点/);
  if (!match) return null;
  return { cost: Number(match[1]), balance: Number(match[2]) };
}

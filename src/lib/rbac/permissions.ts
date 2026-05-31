export const ROLES = {
  PLATFORM_SUPER_ADMIN: "PLATFORM_SUPER_ADMIN",
  AUDIT_ADMIN: "AUDIT_ADMIN",
  SECURITY_ADMIN: "SECURITY_ADMIN",
  TENANT_ADMIN: "TENANT_ADMIN",
  STRATEGY_EDITOR: "STRATEGY_EDITOR",
  CONTENT_EDITOR: "CONTENT_EDITOR",
  MONITOR: "MONITOR",
  READONLY: "READONLY",
} as const;

export type RoleCode = (typeof ROLES)[keyof typeof ROLES];

export type Action =
  | "tenant.manage"
  | "audit.view"
  | "security.manage"
  | "member.manage"
  | "credit.view"
  | "credit.recharge"
  | "credit.configure"
  | "client.manage"
  | "report.generate"
  | "report.view"
  | "report.export"
  | "campaign.manage"
  | "strategy.manage"
  | "strategy.lock"
  | "content.generate"
  | "content.edit"
  | "content.export"
  | "media.manage"
  | "monitor.manage"
  | "negative.view"
  | "negative.manage"
  | "knowledge.manage"
  | "source.manage"
  | "probe.manage"
  | "integration.manage";

const rolePermissions: Record<RoleCode, Action[]> = {
  PLATFORM_SUPER_ADMIN: [
    "tenant.manage",
    "credit.recharge",
    "credit.configure",
    "audit.view",
  ],
  AUDIT_ADMIN: ["audit.view"],
  SECURITY_ADMIN: ["security.manage", "audit.view"],
  TENANT_ADMIN: [
    "member.manage",
    "credit.view",
    "client.manage",
    "report.generate",
    "report.view",
    "report.export",
    "campaign.manage",
    "strategy.manage",
    "strategy.lock",
    "content.generate",
    "content.edit",
    "content.export",
    "media.manage",
    "monitor.manage",
    "negative.manage",
    "knowledge.manage",
    "source.manage",
    "probe.manage",
    "integration.manage",
  ],
  STRATEGY_EDITOR: [
    "credit.view",
    "client.manage",
    "report.generate",
    "report.view",
    "report.export",
    "campaign.manage",
    "strategy.manage",
    "strategy.lock",
    "content.generate",
    "content.edit",
    "content.export",
    "media.manage",
    "monitor.manage",
    "negative.manage",
    "knowledge.manage",
    "source.manage",
  ],
  CONTENT_EDITOR: [
    "credit.view",
    "report.view",
    "campaign.manage",
    "strategy.manage",
    "content.generate",
    "content.edit",
    "content.export",
    "media.manage",
    "knowledge.manage",
  ],
  MONITOR: [
    "credit.view",
    "report.view",
    "monitor.manage",
    "negative.manage",
  ],
  READONLY: [
    "credit.view",
    "report.view",
    "negative.view",
  ],
};

export function parseRoles(rolesJson: string): RoleCode[] {
  try {
    return JSON.parse(rolesJson) as RoleCode[];
  } catch {
    return [];
  }
}

export function can(roles: RoleCode[], action: Action): boolean {
  if (roles.includes(ROLES.PLATFORM_SUPER_ADMIN)) {
    return true;
  }
  return roles.some((role) => rolePermissions[role]?.includes(action));
}

export function isReadOnly(roles: RoleCode[]): boolean {
  return roles.length === 1 && roles[0] === ROLES.READONLY;
}

export function requireNotReadOnly(roles: RoleCode[]): void {
  if (isReadOnly(roles)) {
    throw new Error("只读账号无法执行此操作");
  }
}

export function requireViewAccess(
  roles: RoleCode[],
  editAction: Action
): void {
  if (isReadOnly(roles)) return;
  requirePermission(roles, editAction);
}

export function requirePermission(
  roles: RoleCode[],
  action: Action
): void {
  if (!can(roles, action)) {
    throw new Error("权限不足");
  }
}

export function requireAnyPermission(
  roles: RoleCode[],
  actions: Action[]
): void {
  if (actions.some((action) => can(roles, action))) return;
  throw new Error("权限不足");
}

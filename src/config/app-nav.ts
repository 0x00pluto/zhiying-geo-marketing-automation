import type { Action, RoleCode } from "@/lib/rbac/permissions";
import { can, isReadOnly } from "@/lib/rbac/permissions";

export type AppNavItem = {
  title: string;
  href: string;
  /** 满足任一权限即可见 */
  permissions?: Action[];
  /** 单一权限（等价于 permissions 仅含一项） */
  permission?: Action;
};

export type AppNavGroup = {
  label: string;
  items: AppNavItem[];
};

export const appNavGroups: AppNavGroup[] = [
  {
    label: "工作台",
    items: [{ title: "概览", href: "/" }],
  },
  {
    label: "核心业务",
    items: [
      {
        title: "客户工作区",
        href: "/clients",
        permissions: ["client.manage", "report.view"],
      },
      { title: "GEO 报告", href: "/reports", permission: "report.view" },
      { title: "营销目标", href: "/campaigns", permission: "campaign.manage" },
      { title: "发布策略", href: "/strategies", permission: "strategy.manage" },
      {
        title: "内容生产",
        href: "/contents",
        permissions: ["content.edit", "content.generate"],
      },
      { title: "媒体渠道", href: "/media", permission: "media.manage" },
    ],
  },
  {
    label: "运营监测",
    items: [
      { title: "效果监测", href: "/monitoring", permission: "monitor.manage" },
      {
        title: "负面预警",
        href: "/negative-events",
        permissions: ["negative.manage", "negative.view"],
      },
      { title: "收录看板", href: "/analytics", permission: "probe.manage" },
    ],
  },
  {
    label: "知识与扩展",
    items: [
      { title: "知识库", href: "/knowledge", permission: "knowledge.manage" },
      { title: "信源清洗", href: "/sources", permission: "source.manage" },
      {
        title: "幻觉纠错",
        href: "/hallucinations",
        permission: "knowledge.manage",
      },
      {
        title: "外部集成",
        href: "/integrations",
        permission: "integration.manage",
      },
    ],
  },
  {
    label: "系统",
    items: [
      { title: "积分中心", href: "/credits", permission: "credit.view" },
      { title: "成员设置", href: "/settings", permission: "member.manage" },
      { title: "审计日志", href: "/audit", permission: "audit.view" },
    ],
  },
];

function resolveNavPermissions(item: AppNavItem): Action[] {
  if (item.permissions?.length) return item.permissions;
  if (item.permission) return [item.permission];
  return [];
}

/** 侧栏菜单项是否对当前角色可见（与页面加载权限保持一致） */
export function canAccessNavItem(roles: RoleCode[], item: AppNavItem): boolean {
  if (item.href === "/") return true;

  const permissions = resolveNavPermissions(item);
  if (permissions.length === 0) return false;

  // 内容生产：只读账号可浏览，与 requireViewAccess 行为一致
  if (item.href === "/contents" && isReadOnly(roles)) {
    return true;
  }

  return permissions.some((action) => can(roles, action));
}

export function filterNavGroupsForRoles(
  groups: AppNavGroup[],
  roles: RoleCode[]
): AppNavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessNavItem(roles, item)),
    }))
    .filter((group) => group.items.length > 0);
}

export type AppBreadcrumbEntry = {
  label: string;
  href?: string;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const segmentLabels: Record<string, string> = {
  new: "新建",
  invite: "邀请",
  publish: "发布",
  edit: "编辑",
  review: "审核",
  eval: "RAG 评估",
  security: "安全策略",
};

const idContextLabels: Record<string, string> = {
  clients: "客户详情",
  reports: "报告详情",
  campaigns: "营销目标",
  strategies: "策略详情",
  contents: "内容详情",
  monitoring: "监测任务",
  "negative-events": "负面事件",
  knowledge: "知识条目",
};

function getTailSegmentLabel(segment: string, parentSegment?: string): string {
  if (segmentLabels[segment]) return segmentLabels[segment];
  if (UUID_REGEX.test(segment)) {
    return parentSegment
      ? (idContextLabels[parentSegment] ?? "详情")
      : "详情";
  }
  return segment;
}

function resolveNavMatch(pathname: string): {
  group: AppNavGroup;
  item: AppNavItem;
} | null {
  let best: { group: AppNavGroup; item: AppNavItem; hrefLength: number } | null =
    null;

  for (const group of appNavGroups) {
    for (const item of group.items) {
      if (item.href === "/") {
        if (pathname === "/") {
          best = { group, item, hrefLength: 1 };
        }
        continue;
      }

      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        if (!best || item.href.length > best.hrefLength) {
          best = { group, item, hrefLength: item.href.length };
        }
      }
    }
  }

  return best ? { group: best.group, item: best.item } : null;
}

/** 按侧栏分组层级生成面包屑，如：核心业务 / 媒体渠道 */
export function buildAppBreadcrumbs(pathname: string): AppBreadcrumbEntry[] {
  const match = resolveNavMatch(pathname);

  if (!match) {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length === 0) return [{ label: "概览" }];
    return segments.map((segment, index) => {
      const href = `/${segments.slice(0, index + 1).join("/")}`;
      const isLast = index === segments.length - 1;
      return {
        label: getTailSegmentLabel(segment, segments[index - 1]),
        href: isLast ? undefined : href,
      };
    });
  }

  const { group, item } = match;
  const itemSegments = item.href.split("/").filter(Boolean);
  const pathSegments = pathname.split("/").filter(Boolean);
  const tailSegments = pathSegments.slice(itemSegments.length);
  const crumbs: AppBreadcrumbEntry[] = [];

  if (group.items.length > 1) {
    crumbs.push({ label: group.label });
  }

  if (tailSegments.length === 0) {
    crumbs.push({ label: item.title });
    return crumbs;
  }

  crumbs.push({ label: item.title, href: item.href });

  tailSegments.forEach((segment, index) => {
    const href = `${item.href}/${tailSegments.slice(0, index + 1).join("/")}`;
    const isLast = index === tailSegments.length - 1;
    const parentSegment =
      index === 0
        ? itemSegments[itemSegments.length - 1]
        : tailSegments[index - 1];

    crumbs.push({
      label: getTailSegmentLabel(segment, parentSegment),
      href: isLast ? undefined : href,
    });
  });

  return crumbs;
}

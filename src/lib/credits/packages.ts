export type PackagePlanId = "basic" | "professional" | "enterprise";

export type PackagePlan = {
  id: PackagePlanId;
  name: string;
  monthlyCredits: number;
  description: string;
};

export const PACKAGE_PLANS: PackagePlan[] = [
  {
    id: "basic",
    name: "基础版",
    monthlyCredits: 1000,
    description: "约 5 份报告 + 50 条 Q&A",
  },
  {
    id: "professional",
    name: "专业版",
    monthlyCredits: 5000,
    description: "多客户并行，适合 GEO 服务公司",
  },
  {
    id: "enterprise",
    name: "企业版",
    monthlyCredits: 20000,
    description: "大型机构，可配置扣点覆盖",
  },
];

export function getPackagePlan(id?: string | null): PackagePlan | undefined {
  return PACKAGE_PLANS.find((p) => p.id === id);
}

import { listCreditRules, listTenants } from "@/actions/platform";
import { PricingPageClient } from "./pricing-page-client";

export default async function PricingPage() {
  const [rules, tenants] = await Promise.all([
    listCreditRules(),
    listTenants(),
  ]);
  return <PricingPageClient rules={rules} tenants={tenants} />;
}

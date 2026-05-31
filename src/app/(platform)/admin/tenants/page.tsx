import { listPackagePlans, listTenants } from "@/actions/platform";
import { TenantsPageClient } from "./tenants-page-client";

export default async function TenantsPage() {
  const [tenants, packagePlans] = await Promise.all([
    listTenants(),
    listPackagePlans(),
  ]);
  return <TenantsPageClient tenants={tenants} packagePlans={packagePlans} />;
}

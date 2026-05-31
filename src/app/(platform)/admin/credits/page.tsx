import { listTenants } from "@/actions/platform";
import { CreditsRechargeClient } from "./credits-recharge-client";

export default async function PlatformCreditsPage() {
  const tenants = await listTenants();
  return <CreditsRechargeClient tenants={tenants} />;
}

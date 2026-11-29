export const instant = false;

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getAgencyLinkedFinancials } from "@/app/lib/finance-sync";
import { DebtsClient } from "./debts-client";

export default async function DettesPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/login");

  const data = await getAgencyLinkedFinancials(agencyId);

  return (
    <DebtsClient
      clients={data.clients}
      debts={data.debts}
      partialItems={data.partialItems}
    />
  );
}
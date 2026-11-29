import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import SettingsClient from "./settings-client";

export default async function SettingsPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;

  if (!agencyId) return redirect("/login");

  let agency: any = null;
  let team: any[] = [];

  try {
    [agency, team] = await Promise.all([
      prisma.agency.findUnique({ where: { id: agencyId } }),
      prisma.user.findMany({
        where: { agencyId },
        orderBy: { createdAt: "asc" },
      }),
    ]);
  } catch (err) {
    console.error("SettingsPage DB error:", err);
  }

  const isAdmin =
    session?.user?.role === "AGENCY_ADMIN" || session?.user?.role === "SUPER_ADMIN";

  return <SettingsClient agency={agency} team={team} isAdmin={isAdmin} />;
}
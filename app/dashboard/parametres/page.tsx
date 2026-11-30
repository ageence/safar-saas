import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import SettingsClient from "./settings-client";

export default async function SettingsPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;

  if (!agencyId) return redirect("/login");

  let agency: any = null;

  try {
    agency = await prisma.agency.findUnique({
      where: { id: agencyId },
    });
  } catch (err) {
    console.error("SettingsPage DB error:", err);
  }

  return <SettingsClient agency={agency} />;
}
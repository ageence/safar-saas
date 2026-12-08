import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import VisaFormClient from "./visa-form-client";

export const instant = false;

export default async function PublicVisaPage({
  params,
}: {
  params: Promise<{ agencyId: string }>;
}) {
  const resolvedParams = await params;

  const agency = await prisma.agency.findUnique({
    where: { id: resolvedParams.agencyId },
    select: { id: true, name: true, phone: true, address: true },
  });

  if (!agency) return notFound();

  return (
    <main className="force-light min-h-screen bg-[#FAF9F6] selection:bg-sky-500 selection:text-white">
      <VisaFormClient agency={agency} />
    </main>
  );
}
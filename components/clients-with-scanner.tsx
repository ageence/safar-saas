"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ScanLine } from "lucide-react";
import ClientsClient from "@/app/dashboard/clients/clients-client";
import { PassportScannerModal } from "@/components/passport-scanner-modal";

export function ClientsWithScanner({ bookings }: { bookings: any[] }) {
  const router = useRouter();
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  return (
    <div className="relative w-full">
      {/* Barre d'action discrète en haut à droite pour ouvrir le Scanner OCR */}
      <div className="flex justify-end mb-4">
        <button
          type="button"
          onClick={() => setIsScannerOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-black text-sm shadow-lg shadow-cyan-500/20 transition-all hover:scale-[1.02] active:scale-95"
        >
          <ScanLine className="w-4 h-4" />
          Scanner Passeport (OCR)
        </button>
      </div>

      {/* Ton interface Clients existante, 100% inchangée */}
      <ClientsClient bookings={bookings} />

      {/* Modal OCR avec vérification manuelle avant sauvegarde */}
      <PassportScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
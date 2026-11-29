"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BusFront,
  MessageCircle,
  Send,
  UserCheck,
  X,
  Armchair,
} from "lucide-react";
import { assignBusSeatAction, releaseBusSeatAction } from "@/app/actions/bus-seats";

function formatAlgeriaWhatsappPhone(rawPhone: string) {
  const digits = (rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("213")) return digits;
  if (digits.startsWith("0")) return `213${digits.slice(1)}`;
  return `213${digits}`;
}

export function InteractiveToolsClient({
  agencyName,
  programs,
  clients,
}: {
  agencyName: string;
  programs: any[];
  clients: { id: string; firstName: string; lastName: string; phone: string }[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"bus" | "whatsapp">("bus");

  // Plan de bus
  const [selectedProgramId, setSelectedProgramId] = useState(programs[0]?.id || "");
  const currentProgram = programs.find((p) => p.id === selectedProgramId) || programs[0];
  const [selectedBusId, setSelectedBusId] = useState(currentProgram?.buses?.[0]?.id || "");
  const activeBus =
    currentProgram?.buses?.find((b: any) => b.id === selectedBusId) ||
    currentProgram?.buses?.[0] ||
    null;

  const [seatModalNumber, setSeatModalNumber] = useState<number | null>(null);
  const [chosenBookingId, setChosenBookingId] = useState("");
  const [savingSeat, setSavingSeat] = useState(false);

  // WhatsApp
  const [waPhone, setWaPhone] = useState(clients[0]?.phone || "");
  const [waClientName, setWaClientName] = useState(
    clients[0] ? `${clients[0].firstName} ${clients[0].lastName}`.trim() : ""
  );
  const [waTemplate, setWaTemplate] = useState<"CONFIRMATION" | "PAIEMENT" | "VISA">("CONFIRMATION");
  const [waCustomMessage, setWaCustomMessage] = useState("");

  const handleProgramChange = (progId: string) => {
    setSelectedProgramId(progId);
    const found = programs.find((p) => p.id === progId);
    setSelectedBusId(found?.buses?.[0]?.id || "");
    setSeatModalNumber(null);
  };

  const handleOpenSeat = (seatNum: number, existingBooking: any) => {
    if (existingBooking) {
      setChosenBookingId(existingBooking.id);
    } else {
      const unassigned = (currentProgram?.bookings || []).find((b: any) => !b.seatNumber);
      setChosenBookingId(unassigned?.id || currentProgram?.bookings?.[0]?.id || "");
    }
    setSeatModalNumber(seatNum);
  };

  const handleConfirmSeat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProgram || !activeBus || seatModalNumber === null || !chosenBookingId) return;
    setSavingSeat(true);
    const res = await assignBusSeatAction({
      programId: currentProgram.id,
      busId: activeBus.id,
      seatNumber: seatModalNumber,
      bookingId: chosenBookingId,
    });
    setSavingSeat(false);
    if (res.success) {
      setSeatModalNumber(null);
      router.refresh();
    }
  };

  const handleReleaseSeat = async (bookingId: string) => {
    if (!currentProgram) return;
    setSavingSeat(true);
    await releaseBusSeatAction(currentProgram.id, bookingId);
    setSavingSeat(false);
    setSeatModalNumber(null);
    router.refresh();
  };

  const buildWhatsappText = () => {
    if (waCustomMessage.trim()) return waCustomMessage.trim();
    const name = waClientName.trim() || "Cher(ère) client(e)";
    if (waTemplate === "PAIEMENT") {
      return `Bonjour ${name}, nous vous rappelons votre dossier auprès de ${agencyName}. N'hésitez pas à passer à l'agence ou nous contacter pour le suivi de votre règlement. Merci !`;
    }
    if (waTemplate === "VISA") {
      return `Bonjour ${name}, voici une mise à jour concernant votre dossier de voyage / visa auprès de ${agencyName}. Nous restons à votre disposition pour toute information complémentaire.`;
    }
    return `Bonjour ${name}, votre inscription est bien enregistrée chez ${agencyName}. Merci pour votre confiance !`;
  };

  const handleOpenWhatsapp = () => {
    const formattedPhone = formatAlgeriaWhatsappPhone(waPhone);
    const text = encodeURIComponent(buildWhatsappText());
    const url = formattedPhone
      ? `https://wa.me/${formattedPhone}?text=${text}`
      : `https://wa.me/?text=${text}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const busBookings = (currentProgram?.bookings || []).filter(
    (b: any) => activeBus && (b.busId === activeBus.id || (!b.busId && currentProgram.buses.length === 1))
  );

  const seatsCount = activeBus ? Number(activeBus.capacity) || 49 : 0;
  const seatNumbers = Array.from({ length: seatsCount }, (_, i) => i + 1);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* HEADER */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-cyan-400 text-xs font-black uppercase tracking-widest mb-1">
            Module 5 • Outils Interactifs
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            Plan de Bus Interactif & WhatsApp
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            Attribue les places numérotées dans le bus et envoie des messages WhatsApp rapides aux clients.
          </p>
        </div>

        <div className="flex bg-slate-950/70 p-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setTab("bus")}
            className={`px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all ${
              tab === "bus"
                ? "bg-amber-400 text-slate-950 shadow-lg"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <BusFront className="w-4 h-4" /> Plan de Bus
          </button>
          <button
            onClick={() => setTab("whatsapp")}
            className={`px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all ${
              tab === "whatsapp"
                ? "bg-emerald-500 text-slate-950 shadow-lg"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <MessageCircle className="w-4 h-4" /> WhatsApp Direct
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ONGLET 1 : PLAN DE BUS INTERACTIF                        */}
      {/* ======================================================== */}
      {tab === "bus" && (
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          {programs.length === 0 ? (
            <p className="text-center py-10 text-slate-400 font-bold">
              Crée d&apos;abord un programme Omra et un bus pour utiliser le plan de sièges interactif.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Programme Omra
                  </label>
                  <select
                    value={currentProgram?.id || ""}
                    onChange={(e) => handleProgramChange(e.target.value)}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    {programs.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-500">Bus</label>
                  <select
                    value={activeBus?.id || ""}
                    onChange={(e) => setSelectedBusId(e.target.value)}
                    className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    {(currentProgram?.buses || []).map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.capacity} places)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!activeBus ? (
                <p className="text-center py-8 text-slate-400 font-bold">
                  Aucun bus ajouté sur ce programme.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-bold">
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded bg-emerald-50 border border-emerald-300 inline-block" />
                        Libre
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded bg-amber-400 inline-block" />
                        Occupé (cliquer pour modifier/libérer)
                      </span>
                    </div>
                    <span className="font-black text-slate-700 dark:text-slate-200">
                      Places assignées :{" "}
                      {busBookings.filter((b: any) => b.seatNumber).length} / {seatsCount}
                    </span>
                  </div>

                  {/* GRILLE DES SIÈGES */}
                  <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
                    <div className="text-center text-xs font-black uppercase tracking-widest text-slate-400 mb-6 pb-3 border-b border-slate-200 dark:border-slate-800">
                      Avant du Bus / Chauffeur
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3">
                      {seatNumbers.map((seatNum) => {
                        const occupant = busBookings.find(
                          (b: any) => Number(b.seatNumber) === seatNum
                        );
                        return (
                          <button
                            key={seatNum}
                            type="button"
                            onClick={() => handleOpenSeat(seatNum, occupant)}
                            className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 ${
                              occupant
                                ? "bg-amber-400 border-amber-500 text-slate-950 shadow-sm hover:bg-amber-300"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500"
                            }`}
                            title={
                              occupant
                                ? `Siège ${seatNum} : ${occupant.clientName}`
                                : `Siège ${seatNum} : Libre`
                            }
                          >
                            <Armchair className="w-4 h-4" />
                            <span className="text-xs font-black">#{seatNum}</span>
                            <span className="text-[10px] font-bold truncate max-w-full">
                              {occupant ? occupant.clientName.split(" ")[0] : "Libre"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* ONGLET 2 : WHATSAPP CLIENT (MESSAGES PRÉ-REMPLIS)        */}
      {/* ======================================================== */}
      {tab === "whatsapp" && (
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-sm max-w-3xl space-y-5">
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-500" /> Envoyer un Message WhatsApp Client
          </h2>

          <div>
            <label className="text-xs font-black uppercase text-slate-500">
              Choisir un client enregistré
            </label>
            <select
              onChange={(e) => {
                const c = clients.find((item) => item.id === e.target.value);
                if (c) {
                  setWaPhone(c.phone || "");
                  setWaClientName(`${c.firstName} ${c.lastName}`.trim());
                }
              }}
              className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
            >
              <option value="">Sélectionner un client...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName} ({c.phone})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-black uppercase text-slate-500">Nom du client</label>
              <input
                value={waClientName}
                onChange={(e) => setWaClientName(e.target.value)}
                placeholder="Ex: Benali Karim"
                className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-black uppercase text-slate-500">
                Téléphone WhatsApp
              </label>
              <input
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
                placeholder="0550 12 34 56"
                className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black uppercase text-slate-500">Modèle rapide</label>
            <div className="flex flex-wrap gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => {
                  setWaTemplate("CONFIRMATION");
                  setWaCustomMessage("");
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-black ${
                  waTemplate === "CONFIRMATION"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                Confirmation Dossier
              </button>
              <button
                type="button"
                onClick={() => {
                  setWaTemplate("PAIEMENT");
                  setWaCustomMessage("");
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-black ${
                  waTemplate === "PAIEMENT"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                Rappel Paiement / Avance
              </button>
              <button
                type="button"
                onClick={() => {
                  setWaTemplate("VISA");
                  setWaCustomMessage("");
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-black ${
                  waTemplate === "VISA"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                Suivi Visa / Documents
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-black uppercase text-slate-500">Message</label>
            <textarea
              rows={4}
              value={waCustomMessage || buildWhatsappText()}
              onChange={(e) => setWaCustomMessage(e.target.value)}
              className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium text-sm"
            />
          </div>

          <button
            type="button"
            onClick={handleOpenWhatsapp}
            className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all"
          >
            <Send className="w-4 h-4" /> Ouvrir dans WhatsApp
          </button>
        </div>
      )}

      {/* MODAL ATTRIBUTION SIÈGE */}
      {seatModalNumber !== null && activeBus && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-amber-500" /> Siège #{seatModalNumber} —{" "}
                {activeBus.name}
              </h3>
              <button
                onClick={() => setSeatModalNumber(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const currentOccupant = busBookings.find(
                (b: any) => Number(b.seatNumber) === seatModalNumber
              );
              return (
                <form onSubmit={handleConfirmSeat} className="space-y-4">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500">
                      Assigner un pèlerin
                    </label>
                    <select
                      value={chosenBookingId}
                      onChange={(e) => setChosenBookingId(e.target.value)}
                      className="w-full mt-1 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                    >
                      {(currentProgram?.bookings || []).map((b: any) => (
                        <option key={b.id} value={b.id}>
                          {b.clientName}{" "}
                          {b.seatNumber ? `(Actuellement siège #${b.seatNumber})` : "(Sans place)"}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSeat}
                    className="w-full py-3.5 bg-slate-900 hover:bg-emerald-600 text-white font-black rounded-xl transition-colors"
                  >
                    {savingSeat ? "Enregistrement..." : "Valider la Place"}
                  </button>

                  {currentOccupant && (
                    <button
                      type="button"
                      disabled={savingSeat}
                      onClick={() => handleReleaseSeat(currentOccupant.id)}
                      className="w-full py-3 bg-rose-50 hover:bg-rose-100 text-rose-600 font-black rounded-xl text-sm"
                    >
                      Libérer le Siège #{seatModalNumber} ({currentOccupant.clientName})
                    </button>
                  )}
                </form>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
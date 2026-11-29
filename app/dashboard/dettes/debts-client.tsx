"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Plus,
  UserPlus,
  Wallet,
  AlertCircle,
  CheckCircle2,
  X,
  ArrowUpRight,
} from "lucide-react";
import {
  createDebtAction,
  addDebtPaymentAction,
  recordInvoicePartialPaymentAction,
} from "@/app/actions/debts";

export function DebtsClient({
  clients,
  debts,
  partialOmraClients,
  partialInvoices,
}: {
  clients: { id: string; firstName: string; lastName: string; phone: string }[];
  debts: any[];
  partialOmraClients: any[];
  partialInvoices: any[];
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Formulaire Dette / Client Endetté
  const [direction, setDirection] = useState<"CLIENT_OWES" | "AGENCY_OWES">("CLIENT_OWES");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [createNewClient, setCreateNewClient] = useState(true);
  const [partyName, setPartyName] = useState("");
  const [partyPhone, setPartyPhone] = useState("");
  const [label, setLabel] = useState("");
  const [totalAmount, setTotalAmount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [dueDate, setDueDate] = useState("");

  // Calculs globaux
  const clientDebtsRemaining = debts
    .filter((d) => d.direction === "CLIENT_OWES")
    .reduce((s, d) => s + d.remaining, 0);

  const partialRemaining =
    partialOmraClients.reduce((s, p) => s + p.remaining, 0) +
    partialInvoices.reduce((s, p) => s + p.remaining, 0);

  const totalClientReceivables = clientDebtsRemaining + partialRemaining;

  const agencyDebtsRemaining = debts
    .filter((d) => d.direction === "AGENCY_OWES")
    .reduce((s, d) => s + d.remaining, 0);

  const totalPaidOnDebts = debts.reduce((s, d) => s + (d.paidAmount || 0), 0);

  const handleSelectClient = (id: string) => {
    setSelectedClientId(id);
    const c = clients.find((item) => item.id === id);
    if (c) {
      setPartyName(`${c.firstName} ${c.lastName}`.trim());
      setPartyPhone(c.phone || "");
      setCreateNewClient(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyName.trim() || !label.trim() || totalAmount <= 0) return;
    setSubmitting(true);

    const res = await createDebtAction({
      direction,
      partyName,
      partyPhone,
      clientId: selectedClientId || undefined,
      createNewClientIfMissing: createNewClient,
      label,
      totalAmount,
      paidAmount,
      dueDate: dueDate || undefined,
    });

    setSubmitting(false);
    if (res.success) {
      setModalOpen(false);
      setSelectedClientId("");
      setPartyName("");
      setPartyPhone("");
      setLabel("");
      setTotalAmount(0);
      setPaidAmount(0);
      setDueDate("");
      router.refresh();
    }
  };

  const handleAddPayment = async (debtId: string, remaining: number) => {
    const valStr = prompt(`Montant versé (Reste : ${remaining} DA) :`, String(remaining));
    if (!valStr) return;
    const val = Number(valStr);
    if (!val || val <= 0) return;
    await addDebtPaymentAction(debtId, val);
    router.refresh();
  };

  const handlePayInvoice = async (invoiceId: string, remaining: number) => {
    const valStr = prompt(`Montant versé sur la facture (Reste : ${remaining} DA) :`, String(remaining));
    if (!valStr) return;
    const val = Number(valStr);
    if (!val || val <= 0) return;
    await recordInvoicePartialPaymentAction(invoiceId, val);
    router.refresh();
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* HEADER */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
            Suivi Dettes & Avances
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            Dettes & Clients à Crédit / Avance
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            Calcule ce que les clients doivent (dettes directes & paiements partiels) et les dettes de l&apos;agence.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-2xl text-sm flex items-center gap-2 shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" /> Ajouter une Dette / Client Endetté
        </button>
      </div>

      {/* CARTES RÉCAPITULATIVES */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              Total Reste à Encaisser (Clients)
            </p>
            <p className="text-2xl font-black text-amber-600">
              {new Intl.NumberFormat("fr-DZ").format(totalClientReceivables)} DA
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <ArrowUpRight className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              Dettes Agence (Fournisseurs)
            </p>
            <p className="text-2xl font-black text-rose-600">
              {new Intl.NumberFormat("fr-DZ").format(agencyDebtsRemaining)} DA
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <Wallet className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-slate-400">
              Déjà Versé sur Dettes
            </p>
            <p className="text-2xl font-black text-emerald-600">
              {new Intl.NumberFormat("fr-DZ").format(totalPaidOnDebts)} DA
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 1 : DETTES ENREGISTRÉES */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-amber-500" /> Dossiers de Dettes Enregistrés ({debts.length})
        </h2>

        {debts.length === 0 ? (
          <p className="text-center py-8 text-slate-400 font-bold">
            Aucune dette enregistrée. Clique sur &quot;Ajouter une Dette / Client Endetté&quot; pour en créer une.
          </p>
        ) : (
          <div className="space-y-3">
            {debts.map((d) => (
              <div
                key={d.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                        d.direction === "CLIENT_OWES"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {d.direction === "CLIENT_OWES" ? "Client doit" : "Agence doit"}
                    </span>
                    <span className="text-xs font-bold text-slate-400">{d.status}</span>
                  </div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base mt-1">
                    {d.partyName} {d.partyPhone ? `(${d.partyPhone})` : ""} — {d.label}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                    Total : {new Intl.NumberFormat("fr-DZ").format(d.totalAmount)} DA • Payé :{" "}
                    <span className="text-emerald-600">
                      {new Intl.NumberFormat("fr-DZ").format(d.paidAmount)} DA
                    </span>{" "}
                    • Reste :{" "}
                    <span className="text-rose-600 font-black">
                      {new Intl.NumberFormat("fr-DZ").format(d.remaining)} DA
                    </span>
                  </p>
                </div>

                {d.remaining > 0 ? (
                  <button
                    onClick={() => handleAddPayment(d.id, d.remaining)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black"
                  >
                    + Ajouter Versement
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl">
                    <CheckCircle2 className="w-4 h-4" /> Soldée
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2 : CLIENTS AYANT PAYÉ SEULEMENT UNE PARTIE (OMRA & FACTURES) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">
          Clients avec Paiement Partiel / Reste à Payer ({partialOmraClients.length + partialInvoices.length})
        </h2>

        {partialOmraClients.length === 0 && partialInvoices.length === 0 ? (
          <p className="text-center py-6 text-slate-400 font-bold">
            Aucun client avec paiement partiel détecté.
          </p>
        ) : (
          <div className="space-y-3">
            {partialOmraClients.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-4"
              >
                <div>
                  <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    Omra • Paiement partiel
                  </span>
                  <h3 className="font-black text-slate-900 dark:text-white text-base mt-1">
                    {item.partyName} ({item.partyPhone}) — {item.label}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                    Total : {new Intl.NumberFormat("fr-DZ").format(item.totalAmount)} DA • Payé :{" "}
                    <span className="text-emerald-600">
                      {new Intl.NumberFormat("fr-DZ").format(item.paidAmount)} DA
                    </span>{" "}
                    • Reste :{" "}
                    <span className="text-rose-600 font-black">
                      {new Intl.NumberFormat("fr-DZ").format(item.remaining)} DA
                    </span>
                  </p>
                </div>
              </div>
            ))}

            {partialInvoices.map((inv) => (
              <div
                key={inv.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-4"
              >
                <div>
                  <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700">
                    Facture • Paiement partiel
                  </span>
                  <h3 className="font-black text-slate-900 dark:text-white text-base mt-1">
                    {inv.partyName} — {inv.label}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                    Total : {new Intl.NumberFormat("fr-DZ").format(inv.totalAmount)} DA • Payé :{" "}
                    <span className="text-emerald-600">
                      {new Intl.NumberFormat("fr-DZ").format(inv.paidAmount)} DA
                    </span>{" "}
                    • Reste :{" "}
                    <span className="text-rose-600 font-black">
                      {new Intl.NumberFormat("fr-DZ").format(inv.remaining)} DA
                    </span>
                  </p>
                </div>

                <button
                  onClick={() => handlePayInvoice(inv.rawInvoiceId, inv.remaining)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black"
                >
                  + Encaisser
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL AJOUT DETTE / CLIENT ENDETTÉ */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-500" /> Nouvelle Dette / Client Endetté
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-500">Type de dette</label>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as any)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                >
                  <option value="CLIENT_OWES">Client endetté / Reste à payer client</option>
                  <option value="AGENCY_OWES">Dette de l&apos;agence (Fournisseur / Créancier)</option>
                </select>
              </div>

              {direction === "CLIENT_OWES" && (
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Client existant (optionnel)
                  </label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => handleSelectClient(e.target.value)}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="">Nouveau client ou saisie manuelle...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.firstName} {c.lastName} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {direction === "CLIENT_OWES" ? "Nom & Prénom Client *" : "Fournisseur / Créancier *"}
                  </label>
                  <input
                    required
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    placeholder="Ex: Benali Karim"
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">Téléphone</label>
                  <input
                    value={partyPhone}
                    onChange={(e) => setPartyPhone(e.target.value)}
                    placeholder="0550..."
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              {direction === "CLIENT_OWES" && !selectedClientId && (
                <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createNewClient}
                    onChange={(e) => setCreateNewClient(e.target.checked)}
                    className="w-4 h-4"
                  />
                  Ajouter aussi automatiquement ce client dans ma liste Clients
                </label>
              )}

              <div>
                <label className="text-xs font-black uppercase text-slate-500">Motif / Détail *</label>
                <input
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Ex: Billet avion / Omra / Fournisseur hôtel"
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">Montant Total (DA) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(Number(e.target.value))}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    Déjà Payé / Avance (DA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(Number(e.target.value))}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex justify-between items-center text-sm font-black">
                <span>Reste à payer / Dette nette :</span>
                <span className="text-rose-600">
                  {new Intl.NumberFormat("fr-DZ").format(Math.max(0, totalAmount - paidAmount))} DA
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-slate-900 hover:bg-amber-400 hover:text-slate-950 text-white font-black rounded-xl transition-colors"
              >
                {submitting ? "Enregistrement..." : "Enregistrer"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
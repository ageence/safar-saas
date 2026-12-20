"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { PhoneInput } from "@/components/phone-input";
import {
  Plus,
  Search,
  KeyRound,
  RefreshCw,
  PauseCircle,
  PlayCircle,
  Trash2,
  Calendar,
  History,
  Lock,
  LogOut,
  Building2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  X,
  Copy,
  Check,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  createLicensedAgencyAction,
  renewOrUpdateSubscriptionAction,
  toggleAgencySubscriptionStatusAction,
  resetAgencyAdminPasswordAction,
  deleteLicensedAgencyAction,
  ownerLogoutAction,
} from "@/app/actions/owner-licenses";

function toInputDate(d: Date) {
  return d.toISOString().split("T")[0];
}

function getEffectiveState(agency: any) {
  if (agency.subscriptionStatus === "SUSPENDED") {
    return {
      code: "SUSPENDED",
      label: "Suspendu",
      daysLeft: null as number | null,
    };
  }
  if (!agency.subscriptionEnd) {
    return {
      code: "ACTIVE",
      label: "Actif (Illimité)",
      daysLeft: null as number | null,
    };
  }
  const endMs = new Date(agency.subscriptionEnd).getTime();
  const diffDays = Math.ceil((endMs - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) {
    return { code: "EXPIRED", label: "Expiré", daysLeft: diffDays };
  }
  if (diffDays <= 7) {
    return {
      code: "EXPIRING",
      label: `Expire dans ${diffDays}j`,
      daysLeft: diffDays,
    };
  }
  return {
    code: "ACTIVE",
    label: `Actif (${diffDays}j restants)`,
    daysLeft: diffDays,
  };
}

export function OwnerClient({
  agencies,
  dbError,
}: {
  agencies: any[];
  dbError?: string | null;
}) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "EXPIRING" | "EXPIRED" | "SUSPENDED"
  >("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [renewTarget, setRenewTarget] = useState<any | null>(null);
  const [pwdTarget, setPwdTarget] = useState<any | null>(null);
  const [historyTarget, setHistoryTarget] = useState<any | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [hiddenPwdIds, setHiddenPwdIds] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const todayStr = toInputDate(new Date());
  const defaultEnd = toInputDate(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  );

  const [agencyName, setAgencyName] = useState("");
  const [phone, setPhone] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [planName, setPlanName] = useState("1 MOIS");
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(defaultEnd);

  const [renewMode, setRenewMode] = useState<"RENEW_DAYS" | "SET_CUSTOM_DATES">(
    "RENEW_DAYS"
  );
  const [addDays, setAddDays] = useState(30);
  const [customStart, setCustomStart] = useState(todayStr);
  const [customEnd, setCustomEnd] = useState(defaultEnd);
  const [renewNote, setRenewNote] = useState("");

  const [newAdminPassword, setNewAdminPassword] = useState("");

  const applyPresetDuration = (days: number, label: string) => {
    setPlanName(label);
    const s = startDate ? new Date(startDate) : new Date();
    const e = new Date(s.getTime() + days * 24 * 60 * 60 * 1000);
    setEndDate(toInputDate(e));
  };

  const generateQuickPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let pwd = "Safar";
    for (let i = 0; i < 5; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setAdminPassword(pwd);
  };

  const stats = useMemo(() => {
    let active = 0;
    let expiring = 0;
    let expiredOrSuspended = 0;

    for (const a of agencies) {
      const st = getEffectiveState(a);
      if (st.code === "ACTIVE") active++;
      else if (st.code === "EXPIRING") {
        active++;
        expiring++;
      } else {
        expiredOrSuspended++;
      }
    }

    return {
      total: agencies.length,
      active,
      expiring,
      expiredOrSuspended,
    };
  }, [agencies]);

  const filteredAgencies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agencies.filter((a) => {
      const st = getEffectiveState(a);
      if (statusFilter !== "ALL" && st.code !== statusFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.adminEmail.toLowerCase().includes(q) ||
        a.licenseKey.toLowerCase().includes(q) ||
        (a.phone || "").toLowerCase().includes(q)
      );
    });
  }, [agencies, search, statusFilter]);

  const handleCopy = (tokenId: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedToken(tokenId);
    setTimeout(() => setCopiedToken(null), 1800);
  };

  const togglePwdVisibility = (agencyId: string) => {
    setHiddenPwdIds((prev) => ({ ...prev, [agencyId]: !prev[agencyId] }));
  };

  const handleCreateAgency = async (e: React.FormEvent) => {
    e.preventDefault();

    const missing: string[] = [];
    if (!agencyName.trim()) missing.push("Nom de l'Agence");
    if (!adminName.trim()) missing.push("Nom du Gérant");
    if (!adminEmail.trim()) missing.push("Identifiant / Email");
    if (!adminPassword.trim()) missing.push("Mot de passe");
    if (!startDate) missing.push("Date de début");
    if (!endDate) missing.push("Date d'expiration");

    if (missing.length > 0) {
      alert(`Champ(s) obligatoire(s) manquant(s) : ${missing.join(", ")}`);
      return;
    }

    setSubmitting(true);
    const res = await createLicensedAgencyAction({
      agencyName: agencyName.trim(),
      phone: phone.trim(),
      adminName: adminName.trim(),
      adminEmail: adminEmail.trim(),
      adminPassword: adminPassword.trim(),
      startDate,
      endDate,
      planName,
    });
    setSubmitting(false);

    if (res.success) {
      setCreateOpen(false);
      setAgencyName("");
      setPhone("");
      setAdminName("");
      setAdminEmail("");
      setAdminPassword("");
      setPlanName("1 MOIS");
      setStartDate(todayStr);
      setEndDate(defaultEnd);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewTarget) return;
    setSubmitting(true);
    const res = await renewOrUpdateSubscriptionAction({
      agencyId: renewTarget.id,
      mode: renewMode,
      addDays,
      customStartDate: customStart,
      customEndDate: customEnd,
      note: renewNote,
    });
    setSubmitting(false);

    if (res.success) {
      setRenewTarget(null);
      setRenewNote("");
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdTarget) return;
    setSubmitting(true);
    const res = await resetAgencyAdminPasswordAction(
      pwdTarget.id,
      newAdminPassword
    );
    setSubmitting(false);

    if (res.success) {
      setPwdTarget(null);
      setNewAdminPassword("");
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleToggleSuspend = async (agency: any) => {
    const next =
      agency.subscriptionStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    await toggleAgencySubscriptionStatusAction(agency.id, next);
    router.refresh();
  };

  const handleDeleteAgency = async (agency: any) => {
    if (
      !confirm(
        `Supprimer définitivement l'agence "${agency.name}" et toutes ses données ? Cette action est irréversible.`
      )
    ) {
      return;
    }
    await deleteLicensedAgencyAction(agency.id);
    router.refresh();
  };

  const handleLogout = async () => {
    await ownerLogoutAction();
    router.push("/owner/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-8">
        {dbError && (
          <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-bold">
            {dbError}
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-6 md:p-10 shadow-2xl flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
              Panneau Central Propriétaire • Licences & Abonnements SaaS
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              Gestion des Agences & Abonnements
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-1">
              Crée des clients avec un espace vide isolé, consulte leurs accès et renouvelle leurs abonnements sans perte de données.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setCreateOpen(true)}
              className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-2xl text-sm flex items-center gap-2 shadow-lg transition-all"
            >
              <Plus className="w-5 h-5" /> Nouveau Client / Licence
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-3.5 bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 font-bold rounded-2xl text-sm flex items-center gap-2 transition-all"
            >
              <LogOut className="w-4 h-4" /> Déconnexion
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
            <p className="text-xs font-black uppercase text-slate-400">
              Total Agences
            </p>
            <p className="text-3xl font-black text-white mt-1">{stats.total}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
            <p className="text-xs font-black uppercase text-emerald-400">
              Abonnements Actifs
            </p>
            <p className="text-3xl font-black text-emerald-400 mt-1">
              {stats.active}
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
            <p className="text-xs font-black uppercase text-amber-400">
              Proches Expiration (&le; 7j)
            </p>
            <p className="text-3xl font-black text-amber-400 mt-1">
              {stats.expiring}
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
            <p className="text-xs font-black uppercase text-rose-400">
              Expirés / Suspendus
            </p>
            <p className="text-3xl font-black text-rose-400 mt-1">
              {stats.expiredOrSuspended}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 md:p-5 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher agence, identifiant, clé, téléphone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "ALL", label: "Tous" },
                { key: "ACTIVE", label: "Actifs" },
                { key: "EXPIRING", label: "Bientôt expirés" },
                { key: "EXPIRED", label: "Expirés" },
                { key: "SUSPENDED", label: "Suspendus" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatusFilter(f.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                  statusFilter === f.key
                    ? "bg-amber-400 text-slate-950"
                    : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredAgencies.length === 0 ? (
            <div className="col-span-full bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 font-bold">
              Aucune agence trouvée pour ce filtre.
            </div>
          ) : (
            filteredAgencies.map((a) => {
              const st = getEffectiveState(a);
              const isPwdHidden = Boolean(hiddenPwdIds[a.id]);
              return (
                <div
                  key={a.id}
                  className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-lg"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {st.code === "ACTIVE" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500/15 text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> {st.label}
                          </span>
                        )}
                        {st.code === "EXPIRING" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-500/20 text-amber-300">
                            <AlertTriangle className="w-3.5 h-3.5" /> {st.label}
                          </span>
                        )}
                        {(st.code === "EXPIRED" || st.code === "SUSPENDED") && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-500/20 text-rose-400">
                            <XCircle className="w-3.5 h-3.5" /> {st.label}
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-800 text-slate-300">
                          {a.subscriptionPlan}
                        </span>
                      </div>

                      <h2 className="text-xl font-black text-white mt-2 flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-cyan-400" /> {a.name}
                      </h2>
                      {a.phone && (
                        <p className="text-xs font-medium text-slate-400 mt-0.5">
                          Tél : {a.phone}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopy(`key-${a.id}`, a.licenseKey)}
                      title="Copier la clé de licence"
                      className="font-mono text-xs font-black px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-400 hover:border-amber-400 flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{a.licenseKey}</span>
                      {copiedToken === `key-${a.id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                      )}
                    </button>
                  </div>

                  {/* INFOS COMPTE, MOT DE PASSE VISIBLE & DATES */}
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800/90 text-xs space-y-2">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-400 font-bold">
                        Identifiant Admin :
                      </span>
                      <span className="text-white font-black">
                        {a.adminEmail || "—"}
                      </span>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-400 font-bold">
                        Mot de passe :
                      </span>
                      {a.adminPassword ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-amber-300 font-black bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
                            {isPwdHidden ? "••••••••" : a.adminPassword}
                          </span>
                          <button
                            type="button"
                            onClick={() => togglePwdVisibility(a.id)}
                            title={isPwdHidden ? "Afficher" : "Masquer"}
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white"
                          >
                            {isPwdHidden ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(`pwd-${a.id}`, a.adminPassword)
                            }
                            title="Copier le mot de passe"
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-amber-300"
                          >
                            {copiedToken === `pwd-${a.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setNewAdminPassword("");
                            setPwdTarget(a);
                          }}
                          className="text-[11px] font-bold text-indigo-400 hover:underline"
                        >
                          Définir pour l&apos;afficher ici
                        </button>
                      )}
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold">
                        Début abonnement :
                      </span>
                      <span className="text-slate-200 font-bold">
                        {a.subscriptionStart
                          ? new Date(a.subscriptionStart).toLocaleDateString(
                              "fr-FR"
                            )
                          : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold">
                        Date d&apos;expiration :
                      </span>
                      <span className="text-cyan-400 font-black">
                        {a.subscriptionEnd
                          ? new Date(a.subscriptionEnd).toLocaleDateString(
                              "fr-FR"
                            )
                          : "Illimité"}
                      </span>
                    </div>
                    <div className="pt-2 mt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex flex-wrap gap-3">
                      <span>{a.counts.users} utilisateur(s)</span>
                      <span>•</span>
                      <span>{a.counts.clients} client(s)</span>
                      <span>•</span>
                      <span>{a.counts.bookings} réservation(s)</span>
                      <span>•</span>
                      <span>{a.counts.omraPrograms} programme(s) Omra</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRenewMode("RENEW_DAYS");
                        setAddDays(30);
                        setCustomStart(
                          a.subscriptionStart
                            ? toInputDate(new Date(a.subscriptionStart))
                            : todayStr
                        );
                        setCustomEnd(
                          a.subscriptionEnd
                            ? toInputDate(new Date(a.subscriptionEnd))
                            : defaultEnd
                        );
                        setRenewNote("");
                        setRenewTarget(a);
                      }}
                      className="px-3.5 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 rounded-xl text-xs font-black flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Renouveler / Durée
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleSuspend(a)}
                      className="px-3.5 py-2 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 rounded-xl text-xs font-black flex items-center gap-1.5"
                    >
                      {a.subscriptionStatus === "SUSPENDED" ? (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" /> Réactiver
                        </>
                      ) : (
                        <>
                          <PauseCircle className="w-3.5 h-3.5" /> Suspendre
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNewAdminPassword(a.adminPassword || "");
                        setPwdTarget(a);
                      }}
                      className="px-3.5 py-2 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 rounded-xl text-xs font-black flex items-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" /> Mot de passe
                    </button>

                    <button
                      type="button"
                      onClick={() => setHistoryTarget(a)}
                      className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-black flex items-center gap-1.5"
                    >
                      <History className="w-3.5 h-3.5" /> Historique (
                      {a.logs?.length || 0})
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteAgency(a)}
                      title="Supprimer l'agence"
                      className="p-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 rounded-xl ml-auto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {createOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-7 w-full max-w-xl max-h-[92vh] overflow-y-auto space-y-5 shadow-2xl">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-black text-white">
                  Créer une Nouvelle Agence Cliente (Espace Vide)
                </h3>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="p-2 rounded-full bg-slate-800 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleCreateAgency}
                autoComplete="off"
                className="space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-400">
                      Nom de l&apos;Agence *
                    </label>
                    <input
                      required
                      value={agencyName}
                      onChange={(e) => setAgencyName(e.target.value)}
                      placeholder="Ex: El Waha Voyages"
                      className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-400">
                      Nom du Gérant (Admin Agence) *
                    </label>
                    <input
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Ex: Karim Bensalem"
                      className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black uppercase text-slate-400">
                    Téléphone
                  </label>
                  <PhoneInput
                    value={phone}
                    onChange={setPhone}
                    lang="fr"
                    variant="dark"
                    placeholder="550 00 00 00"
                    className="mt-1 rounded-xl bg-slate-950 border-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-400">
                      Identifiant / Email de connexion *
                    </label>
                    <input
                      required
                      autoComplete="off"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="waha@agence.dz"
                      className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-sm"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-black uppercase text-slate-400">
                        Mot de passe *
                      </label>
                      <button
                        type="button"
                        onClick={generateQuickPassword}
                        className="text-[11px] font-black text-amber-400 hover:underline"
                      >
                        Générer
                      </button>
                    </div>
                    <input
                      required
                      type="text"
                      autoComplete="new-password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Mot de passe visible"
                      className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono font-bold text-sm"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" /> Durée d&apos;abonnement
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { d: 30, label: "1 MOIS" },
                        { d: 90, label: "3 MOIS" },
                        { d: 180, label: "6 MOIS" },
                        { d: 365, label: "12 MOIS" },
                      ].map((preset) => (
                        <button
                          key={preset.d}
                          type="button"
                          onClick={() =>
                            applyPresetDuration(preset.d, preset.label)
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black ${
                            planName === preset.label
                              ? "bg-amber-400 text-slate-950"
                              : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-black uppercase text-slate-400">
                        Date de début *
                      </label>
                      <input
                        required
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full mt-1 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-bold text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-black uppercase text-slate-400">
                        Date d&apos;expiration *
                      </label>
                      <input
                        required
                        type="date"
                        value={endDate}
                        onChange={(e) => {
                          setEndDate(e.target.value);
                          setPlanName("PERSONNALISÉ");
                        }}
                        className="w-full mt-1 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-bold text-xs"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl transition-all"
                >
                  {submitting
                    ? "Création en cours..."
                    : "Créer le Client, Générer la Clé & Activer l'Abonnement"}
                </button>
              </form>
            </div>
          </div>
        )}

        {renewTarget && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-7 w-full max-w-lg space-y-5 shadow-2xl">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-black text-white">
                  Abonnement — {renewTarget.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setRenewTarget(null)}
                  className="p-2 rounded-full bg-slate-800 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl">
                Toutes les données existantes de l&apos;agence (clients, dossiers, finances, Omra) sont conservées intactes.
              </p>

              <form onSubmit={handleRenewSubmit} className="space-y-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRenewMode("RENEW_DAYS")}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-black ${
                      renewMode === "RENEW_DAYS"
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Ajouter une durée (+Jours)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenewMode("SET_CUSTOM_DATES")}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-black ${
                      renewMode === "SET_CUSTOM_DATES"
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Dates personnalisées
                  </button>
                </div>

                {renewMode === "RENEW_DAYS" ? (
                  <div>
                    <div className="flex gap-2 mb-2">
                      {[30, 90, 180, 365].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setAddDays(d)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-black ${
                            addDays === d
                              ? "bg-amber-400 text-slate-950"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          +{d}j
                        </button>
                      ))}
                    </div>
                    <label className="text-xs font-black uppercase text-slate-400">
                      Nombre de jours à ajouter
                    </label>
                    <input
                      required
                      type="number"
                      min={1}
                      value={addDays}
                      onChange={(e) => setAddDays(Number(e.target.value))}
                      className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-black uppercase text-slate-400">
                        Date de début
                      </label>
                      <input
                        required
                        type="date"
                        value={customStart}
                        onChange={(e) => setCustomStart(e.target.value)}
                        className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-black uppercase text-slate-400">
                        Date d&apos;expiration
                      </label>
                      <input
                        required
                        type="date"
                        value={customEnd}
                        onChange={(e) => setCustomEnd(e.target.value)}
                        className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-xs"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-black uppercase text-slate-400">
                    Note interne (optionnel)
                  </label>
                  <input
                    value={renewNote}
                    onChange={(e) => setRenewNote(e.target.value)}
                    placeholder="Ex: Paiement reçu par virement / CCP..."
                    className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl"
                >
                  {submitting ? "Mise à jour..." : "Valider l'Abonnement"}
                </button>
              </form>
            </div>
          </div>
        )}

        {pwdTarget && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-7 w-full max-w-md space-y-5 shadow-2xl">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-black text-white">
                  Mot de Passe — {pwdTarget.adminEmail}
                </h3>
                <button
                  type="button"
                  onClick={() => setPwdTarget(null)}
                  className="p-2 rounded-full bg-slate-800 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase text-slate-400">
                    Nouveau mot de passe (min 4 caractères)
                  </label>
                  <input
                    required
                    type="text"
                    minLength={4}
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Nouveau mot de passe"
                    className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono font-bold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-indigo-500 hover:bg-indigo-400 text-white font-black rounded-xl"
                >
                  {submitting
                    ? "Enregistrement..."
                    : "Enregistrer & Afficher sur le Panel"}
                </button>
              </form>
            </div>
          </div>
        )}

        {historyTarget && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-7 w-full max-w-lg max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-black text-white">
                  Historique Abonnements — {historyTarget.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryTarget(null)}
                  className="p-2 rounded-full bg-slate-800 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {(historyTarget.logs || []).length === 0 ? (
                <p className="text-sm text-slate-400 font-bold py-6 text-center">
                  Aucun historique enregistré pour cette agence.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {historyTarget.logs.map((log: any) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-1"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-black text-amber-400">
                          {log.action}
                        </span>
                        <span className="text-slate-400 font-medium">
                          {new Date(log.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      </div>
                      <p className="text-slate-200 font-bold">
                        Validité :{" "}
                        {new Date(log.startDate).toLocaleDateString("fr-FR")} →{" "}
                        {new Date(log.endDate).toLocaleDateString("fr-FR")}
                        {log.durationDays > 0 ? ` (${log.durationDays}j)` : ""}
                      </p>
                      {log.note && (
                        <p className="text-slate-400">{log.note}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Shield,
  KeyRound,
  Trash2,
  CheckSquare,
  Square,
  X,
  Edit3,
  Eye,
  EyeOff,
  Copy,
  Check,
  Trophy,
  Activity,
  Users,
  Search,
  ChevronDown,
  ChevronRight,
  Clock,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import {
  APP_MODULES,
  ALL_PERMISSION_KEYS,
  type AppModule,
} from "@/lib/modules-registry";
import type { AuditLogRecord } from "@/lib/audit-log";
import { useLanguage } from "@/components/language-provider";
import {
  createEmployeeAction,
  updateEmployeeAction,
  resetEmployeePasswordAction,
  deleteEmployeeAction,
} from "@/app/actions/team";

function formatRelativeTime(
  iso: string | null,
  tr: (fr: string, ar: string, en: string) => string
): string {
  if (!iso) return tr("Jamais connecté", "لم يتصل بعد", "Never connected");
  const diffMin = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  );
  if (diffMin < 2) return tr("À l'instant", "الآن", "Just now");
  if (diffMin < 60)
    return tr(
      `Il y a ${diffMin} min`,
      `منذ ${diffMin} دقيقة`,
      `${diffMin} min ago`
    );
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24)
    return tr(`Il y a ${diffH} h`, `منذ ${diffH} ساعة`, `${diffH} h ago`);
  const diffD = Math.floor(diffH / 24);
  return tr(`Il y a ${diffD} j`, `منذ ${diffD} يوم`, `${diffD} d ago`);
}

export function TeamClient({
  members,
  auditLogs,
}: {
  members: any[];
  auditLogs: AuditLogRecord[];
}) {
  const router = useRouter();
  const { lang, dir, tr } = useLanguage();
  const isAr = String(lang) === "ar";
  const isEn = String(lang) === "en";
  const dateLocale = isEn ? "en-US" : "fr-FR";

  const [tab, setTab] = useState<"team" | "ranking" | "activity">("team");
  const [createOpen, setCreateOpen] = useState(false);
  const [editMember, setEditMember] = useState<any | null>(null);
  const [resetMember, setResetMember] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Mot de passe visible / copie
  const [hiddenPwdIds, setHiddenPwdIds] = useState<Record<string, boolean>>({});
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Accordéon modules dans les modales permissions
  const [expandedModules, setExpandedModules] = useState<
    Record<string, boolean>
  >(() => Object.fromEntries(APP_MODULES.map((m) => [m.key, true])));

  // Création
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedPerms, setSelectedPerms] = useState<string[]>([
    "dashboard",
    "dashboard:view",
    "clients",
    "clients:view",
    "clients:create",
  ]);

  // Reset password
  const [newPwd, setNewPwd] = useState("");

  // Filtres Classement & Journal
  const [rankPeriod, setRankPeriod] = useState<"TODAY" | "7D" | "30D" | "ALL">(
    "30D"
  );
  const [logSearch, setLogSearch] = useState("");
  const [logActorFilter, setLogActorFilter] = useState("ALL");
  const [logActionFilter, setLogActionFilter] = useState("ALL");

  const getModuleLabel = (m: AppModule) =>
    isAr ? m.labelAr : isEn ? m.labelEn : m.labelFr;

  const getSubLabel = (s: {
    labelFr: string;
    labelAr: string;
    labelEn: string;
  }) => (isAr ? s.labelAr : isEn ? s.labelEn : s.labelFr);

  const generateQuickPassword = (setter: (val: string) => void) => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let pwd = "Emp";
    for (let i = 0; i < 5; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setter(pwd);
  };

  const handleCopy = (tokenId: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedToken(tokenId);
    setTimeout(() => setCopiedToken(null), 1600);
  };

  // Cocher / décocher un module entier avec toutes ses sous-sections
  const toggleWholeModule = (
    mod: AppModule,
    list: string[],
    setList: (next: string[]) => void
  ) => {
    const allModKeys = [mod.key, ...mod.subPermissions.map((s) => s.key)];
    const allChecked = allModKeys.every((k) => list.includes(k));
    if (allChecked) {
      setList(list.filter((k) => !allModKeys.includes(k)));
    } else {
      setList(Array.from(new Set([...list, ...allModKeys])));
    }
  };

  // Cocher / décocher une sous-permission précise
  const toggleSubPerm = (
    mod: AppModule,
    subKey: string,
    list: string[],
    setList: (next: string[]) => void
  ) => {
    const exists = list.includes(subKey);
    if (exists) {
      const next = list.filter((k) => k !== subKey);
      const stillHasSub = mod.subPermissions.some((s) => next.includes(s.key));
      setList(stillHasSub ? next : next.filter((k) => k !== mod.key));
    } else {
      setList(Array.from(new Set([...list, mod.key, subKey])));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await createEmployeeAction({
      name,
      email,
      password,
      permissions: selectedPerms,
    });
    setSubmitting(false);
    if (res.success) {
      setCreateOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMember) return;
    setSubmitting(true);
    const res = await updateEmployeeAction({
      employeeId: editMember.id,
      name: editMember.name,
      email: editMember.email,
      permissions: editMember.permissions,
      isActive: editMember.isActive,
    });
    setSubmitting(false);
    if (res.success) {
      setEditMember(null);
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetMember) return;
    setSubmitting(true);
    const res = await resetEmployeePasswordAction(resetMember.id, newPwd);
    setSubmitting(false);
    if (res.success) {
      setResetMember(null);
      setNewPwd("");
      router.refresh();
    } else {
      alert(res.error);
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !confirm(
        tr(
          "Supprimer définitivement ce compte employé ?",
          "هل تريد حذف حساب هذا الموظف نهائياً؟",
          "Permanently delete this employee account?"
        )
      )
    )
      return;
    await deleteEmployeeAction(id);
    router.refresh();
  };

  const onlineCount = members.filter((m) => m.isOnline).length;
  const employeesOnly = members.filter((m) => !m.isAdmin);

  // Calcul du Classement d'activité par période
  const ranking = useMemo(() => {
    const nowMs = Date.now();
    const cutoff =
      rankPeriod === "TODAY"
        ? new Date().setHours(0, 0, 0, 0)
        : rankPeriod === "7D"
        ? nowMs - 7 * 24 * 60 * 60 * 1000
        : rankPeriod === "30D"
        ? nowMs - 30 * 24 * 60 * 60 * 1000
        : 0;

    const periodLogs = auditLogs.filter(
      (l) => new Date(l.createdAt).getTime() >= cutoff
    );

    return members
      .map((m) => {
        const myLogs = periodLogs.filter(
          (l) =>
            l.actorId === m.id ||
            (l.actorEmail &&
              l.actorEmail.toLowerCase() === m.email.toLowerCase())
        );
        const creates = myLogs.filter((l) => l.action === "CREATE").length;
        const updates = myLogs.filter((l) => l.action === "UPDATE").length;
        const deletes = myLogs.filter((l) => l.action === "DELETE").length;
        const payments = myLogs.filter(
          (l) => l.action === "PAYMENT" || l.action === "APPROVE"
        ).length;
        const logins = myLogs.filter((l) => l.action === "LOGIN").length;
        const workActions = creates + updates + deletes + payments;
        const score = creates * 3 + payments * 3 + updates * 2 + deletes + logins;

        return {
          ...m,
          creates,
          updates,
          deletes,
          payments,
          logins,
          workActions,
          totalEvents: myLogs.length,
          score,
        };
      })
      .sort((a, b) => b.score - a.score || b.workActions - a.workActions);
  }, [members, auditLogs, rankPeriod]);

  // Filtrage du Journal global d'activité
  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (logActorFilter !== "ALL" && l.actorId !== logActorFilter)
        return false;
      if (logActionFilter !== "ALL" && l.action !== logActionFilter)
        return false;
      if (!q) return true;
      return (
        l.actorName.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.module.toLowerCase().includes(q) ||
        l.targetLabel.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, logSearch, logActorFilter, logActionFilter]);

  const renderActionBadge = (action: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      CREATE: {
        label: tr("AJOUT", "إضافة", "CREATE"),
        cls: "bg-emerald-500/15 text-emerald-500",
      },
      UPDATE: {
        label: tr("MODIFICATION", "تعديل", "UPDATE"),
        cls: "bg-amber-500/15 text-amber-500",
      },
      DELETE: {
        label: tr("SUPPRESSION", "حذف", "DELETE"),
        cls: "bg-rose-500/15 text-rose-500",
      },
      PAYMENT: {
        label: tr("PAIEMENT", "دفع", "PAYMENT"),
        cls: "bg-cyan-500/15 text-cyan-400",
      },
      APPROVE: {
        label: tr("VALIDATION", "مصادقة", "APPROVAL"),
        cls: "bg-indigo-500/15 text-indigo-400",
      },
      REJECT: {
        label: tr("REFUS", "رفض", "REJECT"),
        cls: "bg-rose-500/15 text-rose-400",
      },
      LOGIN: {
        label: tr("CONNEXION", "تسجيل دخول", "LOGIN"),
        cls: "bg-slate-500/20 text-slate-400",
      },
    };
    const item = map[action] || {
      label: action,
      cls: "bg-slate-500/20 text-slate-400",
    };
    return (
      <span
        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${item.cls}`}
      >
        {item.label}
      </span>
    );
  };

  const renderPermissionsMatrix = (
    list: string[],
    setList: (next: string[]) => void
  ) => (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <label className="text-xs font-black uppercase text-amber-500 flex items-center gap-1.5">
          <Shield className="w-4 h-4" />{" "}
          {tr(
            "Accès Modules, Sous-sections & Actions",
            "صلاحيات الأقسام والفروع والإجراءات",
            "Modules, Sub-sections & Actions Access"
          )}{" "}
          ({list.length} / {ALL_PERMISSION_KEYS.length})
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setList(ALL_PERMISSION_KEYS)}
            className="text-xs font-black text-emerald-500 hover:underline"
          >
            {tr("Tout cocher", "تحديد الكل", "Select all")}
          </button>
          <span className="text-slate-500">•</span>
          <button
            type="button"
            onClick={() => setList([])}
            className="text-xs font-black text-rose-500 hover:underline"
          >
            {tr("Tout décocher", "إلغاء الكل", "Clear all")}
          </button>
        </div>
      </div>

      <div className="space-y-2.5 max-h-[360px] overflow-y-auto pe-1">
        {APP_MODULES.map((mod) => {
          const modKeys = [mod.key, ...mod.subPermissions.map((s) => s.key)];
          const checkedCount = mod.subPermissions.filter((s) =>
            list.includes(s.key)
          ).length;
          const allModChecked = modKeys.every((k) => list.includes(k));
          const someModChecked = checkedCount > 0 || list.includes(mod.key);
          const isOpen = expandedModules[mod.key] !== false;

          return (
            <div
              key={mod.key}
              className={`rounded-2xl border transition-all ${
                someModChecked
                  ? "border-amber-500/40 bg-amber-500/5 dark:bg-amber-500/5"
                  : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60"
              }`}
            >
              <div className="p-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleWholeModule(mod, list, setList)}
                  className="flex items-center gap-2.5 text-start flex-1"
                >
                  {allModChecked ? (
                    <CheckSquare className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  ) : someModChecked ? (
                    <CheckSquare className="w-4 h-4 text-cyan-500 flex-shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  )}
                  <span className="font-black text-xs text-slate-900 dark:text-white">
                    {getModuleLabel(mod)}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    ({checkedCount}/{mod.subPermissions.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setExpandedModules((prev) => ({
                      ...prev,
                      [mod.key]: !isOpen,
                    }))
                  }
                  className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
                >
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight
                      className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`}
                    />
                  )}
                </button>
              </div>

              {isOpen && (
                <div className="px-3 pb-3 pt-1 border-t border-slate-200/60 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {mod.subPermissions.map((sub) => {
                    const checked = list.includes(sub.key);
                    return (
                      <button
                        key={sub.key}
                        type="button"
                        onClick={() =>
                          toggleSubPerm(mod, sub.key, list, setList)
                        }
                        className={`px-2.5 py-2 rounded-xl border text-start text-[11px] font-bold flex items-center gap-2 transition-all ${
                          checked
                            ? "bg-amber-400/15 border-amber-500/50 text-amber-800 dark:text-amber-300"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        )}
                        <span className="leading-tight">
                          {getSubLabel(sub)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div dir={dir} className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* HEADER ADMIN */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
            {tr(
              "Espace Réservé Admin • Contrôle, Présence & Audit",
              "مساحة مخصصة للمدير • المراقبة، الحضور والتدقيق",
              "Admin Workspace • Access Control, Presence & Audit"
            )}
          </p>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            {tr(
              "Équipe, Accès, Classement & Traçabilité",
              "إدارة الفريق، الصلاحيات، الترتيب وسجل النشاط",
              "Team, Permissions, Ranking & Activity Log"
            )}
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            {tr(
              "Crée des employés avec accès sur-mesure, consulte leurs mots de passe, surveille qui est en ligne et qui fait quoi dans le logiciel.",
              "أنشئ حسابات للموظفين بصلاحيات مخصصة، اطلع على كلمات المرور، وتابع المتصلين حالياً وكل عملية تتم في النظام.",
              "Create employees with tailored permissions, view their passwords, track who is online, and audit every action."
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => router.refresh()}
            className="px-4 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-2xl text-sm flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />{" "}
            {tr("Actualiser", "تحديث", "Refresh")}
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-2xl text-sm flex items-center gap-2 shadow-lg"
          >
            <UserPlus className="w-5 h-5" />{" "}
            {tr("Nouvel Employé", "موظف جديد", "New Employee")}
          </button>
        </div>
      </div>

      {/* KPIs PRÉSENCE & ACTIVITÉ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5">
          <p className="text-xs font-black uppercase text-slate-400">
            {tr("Total Équipe", "إجمالي الفريق", "Total Team")}
          </p>
          <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">
            {members.length}
          </p>
          <p className="text-[11px] font-bold text-slate-400 mt-0.5">
            {employeesOnly.length} {tr("employé(s)", "موظف", "employee(s)")}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5">
          <p className="text-xs font-black uppercase text-emerald-500">
            {tr("En ligne maintenant", "متصل الآن", "Online Now")}
          </p>
          <p className="text-3xl font-black text-emerald-500 mt-1">
            {onlineCount}
          </p>
          <p className="text-[11px] font-bold text-slate-400 mt-0.5">
            {members.length - onlineCount}{" "}
            {tr("hors ligne", "غير متصل", "offline")}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5">
          <p className="text-xs font-black uppercase text-amber-500">
            {tr("Top Actif (30j)", "الأكثر نشاطاً (30 يوم)", "Most Active (30d)")}
          </p>
          <p className="text-xl font-black text-slate-900 dark:text-white mt-1 truncate">
            {ranking[0]?.name || "—"}
          </p>
          <p className="text-[11px] font-bold text-amber-500 mt-0.5">
            {ranking[0]?.workActions || 0}{" "}
            {tr("action(s) métier", "عملية منجزة", "work action(s)")}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5">
          <p className="text-xs font-black uppercase text-cyan-500">
            {tr("Actions Tracées", "العمليات المسجلة", "Tracked Actions")}
          </p>
          <p className="text-3xl font-black text-cyan-500 mt-1">
            {auditLogs.length}
          </p>
          <p className="text-[11px] font-bold text-slate-400 mt-0.5">
            {tr(
              "Ajouts, modifs, suppressions",
              "إضافات، تعديلات، حذف",
              "Creates, updates, deletes"
            )}
          </p>
        </div>
      </div>

      {/* ONGLETS */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("team")}
          className={`px-5 py-2.5 rounded-xl font-black text-sm inline-flex items-center gap-2 ${
            tab === "team"
              ? "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Users className="w-4 h-4" />{" "}
          {tr("Équipe & Mots de passe", "الفريق وكلمات المرور", "Team & Passwords")}{" "}
          ({members.length})
        </button>

        <button
          type="button"
          onClick={() => setTab("ranking")}
          className={`px-5 py-2.5 rounded-xl font-black text-sm inline-flex items-center gap-2 ${
            tab === "ranking"
              ? "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Trophy className="w-4 h-4" />{" "}
          {tr("Classement d'activité", "ترتيب النشاط", "Activity Ranking")}
        </button>

        <button
          type="button"
          onClick={() => setTab("activity")}
          className={`px-5 py-2.5 rounded-xl font-black text-sm inline-flex items-center gap-2 ${
            tab === "activity"
              ? "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Activity className="w-4 h-4" />{" "}
          {tr(
            "Journal Global (Qui a fait quoi)",
            "السجل العام (من قام بماذا)",
            "Global Audit Log"
          )}{" "}
          ({auditLogs.length})
        </button>
      </div>

      {/* ONGLET 1 : ÉQUIPE, MOTS DE PASSE VISIBLES & PRÉSENCE */}
      {tab === "team" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {members.map((m) => {
            const isPwdHidden = Boolean(hiddenPwdIds[m.id]);
            return (
              <div
                key={m.id}
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                          m.isOnline
                            ? "bg-emerald-500/15 text-emerald-500"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            m.isOnline
                              ? "bg-emerald-500 animate-pulse"
                              : "bg-slate-400"
                          }`}
                        />
                        {m.isOnline
                          ? tr("En ligne", "متصل الآن", "Online")
                          : tr("Hors ligne", "غير متصل", "Offline")}
                      </span>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          m.isActive
                            ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {m.isActive
                          ? tr("Compte Actif", "حساب نشط", "Active Account")
                          : tr("Désactivé", "معطّل", "Disabled")}
                      </span>
                    </div>

                    <h3 className="text-xl font-black text-slate-900 dark:text-white mt-2">
                      {m.name}
                    </h3>
                    <p className="text-xs font-bold text-slate-500">
                      {tr("Identifiant", "المعرّف", "Login")} :{" "}
                      <span
                        dir="ltr"
                        className="text-slate-900 dark:text-slate-200"
                      >
                        {m.email}
                      </span>
                    </p>
                    <p className="text-[11px] font-bold text-slate-400 mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3" />{" "}
                      {tr("Dernière activité", "آخر نشاط", "Last activity")} :{" "}
                      {formatRelativeTime(m.lastSeenAt, tr)}
                    </p>
                  </div>

                  {!m.isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditMember(m)}
                        title={tr(
                          "Modifier l'employé et ses accès",
                          "تعديل الموظف وصلاحياته",
                          "Edit employee and permissions"
                        )}
                        className="p-2 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 rounded-xl hover:bg-indigo-100"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewPwd(m.visiblePassword || "");
                          setResetMember(m);
                        }}
                        title={tr(
                          "Modifier le mot de passe",
                          "تغيير كلمة المرور",
                          "Change password"
                        )}
                        className="p-2 bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded-xl hover:bg-amber-100"
                      >
                        <KeyRound className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m.id)}
                        title={tr(
                          "Supprimer le compte",
                          "حذف الحساب",
                          "Delete account"
                        )}
                        className="p-2 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 rounded-xl hover:bg-rose-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* MOT DE PASSE VISIBLE POUR L'ADMIN */}
                {!m.isAdmin && (
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-500">
                      {tr("Mot de passe :", "كلمة المرور :", "Password:")}
                    </span>
                    {m.visiblePassword ? (
                      <div className="flex items-center gap-1.5">
                        <span
                          dir="ltr"
                          className="font-mono font-black text-amber-600 dark:text-amber-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1 rounded-lg"
                        >
                          {isPwdHidden ? "••••••••" : m.visiblePassword}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setHiddenPwdIds((prev) => ({
                              ...prev,
                              [m.id]: !prev[m.id],
                            }))
                          }
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-white"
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
                            handleCopy(`pwd-${m.id}`, m.visiblePassword)
                          }
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-amber-400"
                        >
                          {copiedToken === `pwd-${m.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setNewPwd("");
                          setResetMember(m);
                        }}
                        className="text-[11px] font-black text-amber-500 hover:underline"
                      >
                        {tr(
                          "Définir pour l'afficher ici",
                          "تعيين كلمة مرور لعرضها هنا",
                          "Set password to display here"
                        )}
                      </button>
                    )}
                  </div>
                )}

                {/* RÉSUMÉ DES PERMISSIONS */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-[11px] font-black uppercase text-slate-400 mb-2 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5" />{" "}
                    {tr("Accès accordés", "الصلاحيات الممنوحة", "Granted Access")}
                  </p>
                  {m.isAdmin || m.permissions.includes("*") ? (
                    <span className="text-xs font-black text-emerald-500">
                      {tr(
                        "Administrateur Principal — Accès total à tout le logiciel",
                        "المدير الرئيسي — صلاحية كاملة لكل أقسام النظام",
                        "Main Administrator — Full access to all modules"
                      )}
                    </span>
                  ) : m.permissions.length === 0 ? (
                    <span className="text-xs font-bold text-rose-500">
                      {tr(
                        "Aucun accès accordé",
                        "لم تُمنح أي صلاحية",
                        "No access granted"
                      )}
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {APP_MODULES.filter(
                        (mod) =>
                          m.permissions.includes(mod.key) ||
                          mod.subPermissions.some((s) =>
                            m.permissions.includes(s.key)
                          )
                      ).map((mod) => {
                        const subCount = mod.subPermissions.filter((s) =>
                          m.permissions.includes(s.key)
                        ).length;
                        return (
                          <span
                            key={mod.key}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
                          >
                            {getModuleLabel(mod)}{" "}
                            {subCount > 0 && (
                              <span className="text-amber-500 font-black">
                                ({subCount}/{mod.subPermissions.length})
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ONGLET 2 : CLASSEMENT DES EMPLOYÉS LES PLUS ACTIFS */}
      {tab === "ranking" && (
        <div className="space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />{" "}
              {tr(
                "Classement d'activité de l'équipe",
                "ترتيب نشاط أعضاء الفريق",
                "Team Activity Ranking"
              )}
            </h2>
            <div className="flex gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
              {(
                [
                  { id: "TODAY", label: tr("Aujourd'hui", "اليوم", "Today") },
                  { id: "7D", label: tr("7 jours", "7 أيام", "7 days") },
                  { id: "30D", label: tr("30 jours", "30 يوماً", "30 days") },
                  { id: "ALL", label: tr("Tout", "الكل", "All") },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setRankPeriod(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black ${
                    rankPeriod === p.id
                      ? "bg-amber-400 text-slate-950"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-400 text-start">
                  <th className="p-4 text-start">
                    {tr("Rang", "الرتبة", "Rank")}
                  </th>
                  <th className="p-4 text-start">
                    {tr("Membre", "العضو", "Member")}
                  </th>
                  <th className="p-4 text-start">
                    {tr("Présence", "الحضور", "Presence")}
                  </th>
                  <th className="p-4 text-center">
                    {tr("Ajouts", "الإضافات", "Creates")}
                  </th>
                  <th className="p-4 text-center">
                    {tr("Modifications", "التعديلات", "Updates")}
                  </th>
                  <th className="p-4 text-center">
                    {tr("Paiements / Valid.", "المدفوعات / المصادقات", "Payments / Approv.")}
                  </th>
                  <th className="p-4 text-center">
                    {tr("Suppressions", "الحذف", "Deletes")}
                  </th>
                  <th className="p-4 text-end">
                    {tr("Score Activité", "نقاط النشاط", "Activity Score")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {ranking.map((m, idx) => (
                  <tr
                    key={m.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="p-4 font-black">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-xl text-xs font-black ${
                          idx === 0
                            ? "bg-amber-400 text-slate-950"
                            : idx === 1
                            ? "bg-slate-300 text-slate-900"
                            : idx === 2
                            ? "bg-amber-700 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                        }`}
                      >
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="p-4">
                      <p className="font-black text-slate-900 dark:text-white">
                        {m.name}
                      </p>
                      <p className="text-xs text-slate-400 font-bold" dir="ltr">
                        {m.email}
                      </p>
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-black ${
                          m.isOnline ? "text-emerald-500" : "text-slate-400"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            m.isOnline ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        {m.isOnline
                          ? tr("En ligne", "متصل الآن", "Online")
                          : formatRelativeTime(m.lastSeenAt, tr)}
                      </span>
                    </td>
                    <td className="p-4 text-center font-black text-emerald-500">
                      {m.creates}
                    </td>
                    <td className="p-4 text-center font-black text-amber-500">
                      {m.updates}
                    </td>
                    <td className="p-4 text-center font-black text-cyan-500">
                      {m.payments}
                    </td>
                    <td className="p-4 text-center font-black text-rose-500">
                      {m.deletes}
                    </td>
                    <td className="p-4 text-end">
                      <span className="px-3 py-1 rounded-xl bg-amber-400/15 text-amber-600 dark:text-amber-300 font-black">
                        {m.score} {tr("pts", "نقطة", "pts")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ONGLET 3 : JOURNAL GLOBAL D'ACTIVITÉ (AUDIT TRAIL) */}
      {tab === "activity" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-3xl flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
              <input
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder={tr(
                  "Rechercher par employé, module, client, visa, facture...",
                  "ابحث بالموظف، القسم، الزبون، التأشيرة، الفاتورة...",
                  "Search by employee, module, client, visa, invoice..."
                )}
                className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold"
              />
            </div>

            <select
              value={logActorFilter}
              onChange={(e) => setLogActorFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black"
            >
              <option value="ALL">
                {tr("Tous les membres", "كل الأعضاء", "All members")}
              </option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={logActionFilter}
              onChange={(e) => setLogActionFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-black"
            >
              <option value="ALL">
                {tr("Toutes les actions", "كل العمليات", "All actions")}
              </option>
              <option value="CREATE">{tr("Ajouts", "الإضافات", "Creates")}</option>
              <option value="UPDATE">
                {tr("Modifications", "التعديلات", "Updates")}
              </option>
              <option value="DELETE">
                {tr("Suppressions", "الحذف", "Deletes")}
              </option>
              <option value="PAYMENT">
                {tr("Paiements", "المدفوعات", "Payments")}
              </option>
              <option value="APPROVE">
                {tr("Validations B2B", "مصادقات B2B", "B2B Approvals")}
              </option>
              <option value="LOGIN">
                {tr("Connexions", "تسجيلات الدخول", "Logins")}
              </option>
            </select>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            {filteredLogs.length === 0 ? (
              <p className="text-center py-10 text-slate-400 font-bold text-sm">
                {tr(
                  "Aucune activité enregistrée pour ce filtre.",
                  "لا يوجد نشاط مسجل لهذا التصفية.",
                  "No activity recorded for this filter."
                )}
              </p>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {renderActionBadge(log.action)}
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-black text-slate-600 dark:text-slate-300">
                        {log.module}
                      </span>
                      <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                        {tr("par", "بواسطة", "by")} {log.actorName}
                      </span>
                    </div>
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      {log.targetLabel}
                    </p>
                    {log.details && (
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {log.details}
                      </p>
                    )}
                  </div>
                  <span
                    dir="ltr"
                    className="text-xs font-bold text-slate-400 whitespace-nowrap"
                  >
                    {new Date(log.createdAt).toLocaleString(dateLocale, {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODAL CRÉATION EMPLOYÉ + PERMISSIONS COMPLÈTES */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {tr(
                  "Créer un Compte Employé",
                  "إنشاء حساب موظف جديد",
                  "Create Employee Account"
                )}
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Nom complet *", "الاسم الكامل *", "Full name *")}
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tr(
                      "Ex: Amine Mansouri",
                      "مثال: أمين منصوري",
                      "e.g. Amine Mansouri"
                    )}
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr(
                      "Nom d'utilisateur / Email *",
                      "اسم المستخدم / البريد *",
                      "Username / Email *"
                    )}
                  </label>
                  <input
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Ex: amine@agence.dz"
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-bold text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr(
                      "Mot de passe (visible pour l'Admin) *",
                      "كلمة المرور (مرئية للمدير) *",
                      "Password (visible to Admin) *"
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={() => generateQuickPassword(setPassword)}
                    className="text-xs font-black text-amber-500 hover:underline inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />{" "}
                    {tr("Générer", "توليد تلقائي", "Generate")}
                  </button>
                </div>
                <input
                  required
                  type="text"
                  dir="ltr"
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tr(
                    "Mot de passe initial",
                    "كلمة المرور الأولية",
                    "Initial password"
                  )}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono font-bold text-sm text-amber-600 dark:text-amber-300"
                />
              </div>

              {renderPermissionsMatrix(selectedPerms, setSelectedPerms)}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-sm"
              >
                {submitting
                  ? tr("Création en cours...", "جاري الإنشاء...", "Creating...")
                  : tr(
                      "Créer l'Employé & Enregistrer ses Accès",
                      "إنشاء حساب الموظف وحفظ الصلاحيات",
                      "Create Employee & Save Permissions"
                    )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MODIFICATION EMPLOYÉ & PERMISSIONS */}
      {editMember && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {tr("Modifier", "تعديل", "Edit")} — {editMember.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditMember(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Nom complet", "الاسم الكامل", "Full name")}
                  </label>
                  <input
                    required
                    value={editMember.name}
                    onChange={(e) =>
                      setEditMember({ ...editMember, name: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr("Identifiant / Email", "المعرّف / البريد", "Username / Email")}
                  </label>
                  <input
                    required
                    dir="ltr"
                    value={editMember.email}
                    onChange={(e) =>
                      setEditMember({ ...editMember, email: e.target.value })
                    }
                    className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-bold text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-black cursor-pointer">
                <input
                  type="checkbox"
                  checked={editMember.isActive}
                  onChange={(e) =>
                    setEditMember({ ...editMember, isActive: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-500"
                />
                {tr(
                  "Compte actif (décocher pour bloquer la connexion de cet employé)",
                  "حساب نشط (قم بإلغاء التحديد لإيقاف دخول هذا الموظف)",
                  "Active account (uncheck to block employee login)"
                )}
              </label>

              {renderPermissionsMatrix(editMember.permissions, (next) =>
                setEditMember({ ...editMember, permissions: next })
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl text-sm"
              >
                {submitting
                  ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                  : tr(
                      "Enregistrer les Modifications",
                      "حفظ التعديلات",
                      "Save Changes"
                    )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MOT DE PASSE EMPLOYÉ (VISIBLE) */}
      {resetMember && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-7 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {tr("Mot de passe", "كلمة المرور", "Password")} —{" "}
                {resetMember.name}
              </h3>
              <button
                type="button"
                onClick={() => setResetMember(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black uppercase text-slate-500">
                    {tr(
                      "Nouveau mot de passe (min 4 caractères)",
                      "كلمة المرور الجديدة (4 أحرف على الأقل)",
                      "New password (min 4 characters)"
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={() => generateQuickPassword(setNewPwd)}
                    className="text-xs font-black text-amber-500 hover:underline"
                  >
                    {tr("Générer", "توليد", "Generate")}
                  </button>
                </div>
                <input
                  required
                  type="text"
                  dir="ltr"
                  minLength={4}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono font-bold text-amber-600 dark:text-amber-300"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-sm"
              >
                {submitting
                  ? tr("Enregistrement...", "جاري الحفظ...", "Saving...")
                  : tr(
                      "Enregistrer & Afficher dans Équipe",
                      "حفظ وعرض في صفحة الفريق",
                      "Save & Display in Team"
                    )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
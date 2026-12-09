"use client";

import { signOut } from "next-auth/react";
import { AlertTriangle, Lock, Phone, LogOut, RefreshCw } from "lucide-react";
import { useLanguage, type Lang } from "@/components/language-provider";

export function SubscriptionBlockedScreen({
  reason,
  agencyName,
  endDate,
}: {
  reason: "SUSPENDED" | "EXPIRED";
  agencyName?: string;
  endDate?: string | null;
}) {
  const { lang, setLang } = useLanguage();
  const isRtl = lang === "ar";

  const copy = {
    fr: {
      title:
        reason === "SUSPENDED"
          ? "Votre abonnement a été suspendu"
          : "Votre abonnement a expiré",
      desc:
        reason === "SUSPENDED"
          ? "L'accès à votre espace logiciel est temporairement bloqué par l'administrateur."
          : `Votre période d'abonnement est terminée${
              endDate
                ? ` (expiré le ${new Date(endDate).toLocaleDateString("fr-FR")})`
                : ""
            }. Vos données restent sauvegardées en toute sécurité.`,
      cta: "Pour renouveler ou réactiver votre abonnement immédiatement, contactez le responsable :",
      recheck: "Vérifier le renouvellement",
      logout: "Se déconnecter",
    },
    ar: {
      title:
        reason === "SUSPENDED"
          ? "تم إيقاف اشتراكك مؤقتاً"
          : "انتهت صلاحية اشتراكك",
      desc:
        reason === "SUSPENDED"
          ? "تم تعليق الدخول إلى حساب وكالتك من طرف المسؤول."
          : `انتهت مدة اشتراكك${
              endDate
                ? ` (بتاريخ ${new Date(endDate).toLocaleDateString("fr-FR")})`
                : ""
            }. جميع بياناتك محفوظة ولن تضيع عند التجديد.`,
      cta: "لتجديد أو إعادة تفعيل اشتراكك فوراً، يرجى الاتصال بالمسؤول على الرقم :",
      recheck: "التحقق من التجديد",
      logout: "تسجيل الخروج",
    },
    en: {
      title:
        reason === "SUSPENDED"
          ? "Your subscription is suspended"
          : "Your subscription has expired",
      desc:
        reason === "SUSPENDED"
          ? "Access to your agency workspace has been temporarily paused by the administrator."
          : `Your subscription period has ended${
              endDate
                ? ` (expired on ${new Date(endDate).toLocaleDateString("en-GB")})`
                : ""
            }. All your data is safely preserved.`,
      cta: "To renew or reactivate your subscription immediately, please contact the administrator:",
      recheck: "Check renewal status",
      logout: "Sign out",
    },
  }[lang];

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-slate-900 border border-rose-500/40 rounded-[2.5rem] p-8 md:p-10 shadow-2xl text-center space-y-6">
        <div className="flex justify-end">
          <div className="flex bg-slate-950 border border-slate-800 p-1 rounded-xl text-xs font-black">
            {(["fr", "ar", "en"] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2.5 py-1 rounded-lg uppercase transition-colors ${
                  lang === code
                    ? "bg-amber-400 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {code === "ar" ? "عربي" : code}
              </button>
            ))}
          </div>
        </div>

        <div className="w-20 h-20 rounded-3xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto">
          <Lock className="w-10 h-10 text-rose-400" />
        </div>

        {agencyName && (
          <p className="text-xs font-black uppercase tracking-widest text-slate-400">
            {agencyName}
          </p>
        )}

        <div className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-black text-white">
            {copy.title}
          </h1>
          <p className="text-sm text-slate-300 font-medium leading-relaxed">
            {copy.desc}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
          <p className="text-xs font-bold text-slate-400">{copy.cta}</p>
          <a
            href="tel:0676346622"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xl tracking-wider transition-all"
          >
            <Phone className="w-5 h-5" />
            <span dir="ltr">0676346622</span>
          </a>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> {copy.recheck}
          </button>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex-1 py-3 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-bold text-sm flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> {copy.logout}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SubscriptionWarningBanner({
  daysLeft,
  endDate,
}: {
  daysLeft: number;
  endDate?: string | null;
}) {
  const { lang } = useLanguage();
  const isRtl = lang === "ar";
  const isUrgent = daysLeft <= 3;

  const formattedDate = endDate
    ? new Date(endDate).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR")
    : "";

  const message = {
    fr:
      daysLeft <= 0
        ? "URGENT : Votre abonnement expire aujourd'hui ! Veuillez contacter le responsable au 0676346622 pour éviter toute coupure."
        : daysLeft === 1
        ? "URGENT : Votre abonnement expire demain (1 jour restant) ! Veuillez contacter le responsable au 0676346622 pour éviter toute coupure."
        : `Votre abonnement expire dans ${daysLeft} jours${
            formattedDate ? ` (le ${formattedDate})` : ""
          }. Veuillez contacter le responsable au 0676346622 pour renouveler.`,
    ar:
      daysLeft <= 0
        ? "عاجل : سينتهي اشتراكك اليوم! يرجى الاتصال بالمسؤول على الرقم 0676346622 لتجنب توقف الخدمة."
        : daysLeft === 1
        ? "عاجل : سينتهي اشتراكك غداً (تبقى يوم واحد)! يرجى الاتصال بالمسؤول على الرقم 0676346622 لتجنب توقف الخدمة."
        : `تنبيه : تبقى ${daysLeft} أيام على انتهاء اشتراكك${
            formattedDate ? ` (بتاريخ ${formattedDate})` : ""
          }. يرجى الاتصال بالمسؤول على الرقم 0676346622 للتجديد.`,
    en:
      daysLeft <= 0
        ? "URGENT: Your subscription expires today! Contact the administrator at 0676346622 to avoid service interruption."
        : daysLeft === 1
        ? "URGENT: Your subscription expires tomorrow (1 day left)! Contact the administrator at 0676346622 to avoid service interruption."
        : `Your subscription expires in ${daysLeft} days${
            formattedDate ? ` (on ${formattedDate})` : ""
          }. Please contact the administrator at 0676346622 to renew.`,
  }[lang];

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className={`print:hidden w-full px-4 py-3 text-white font-black text-xs md:text-sm flex flex-wrap items-center justify-center gap-3 shadow-lg z-50 ${
        isUrgent
          ? "bg-rose-600 border-b border-rose-400"
          : "bg-amber-600 border-b border-amber-400"
      }`}
    >
      <AlertTriangle
        className={`w-4 h-4 flex-shrink-0 ${isUrgent ? "animate-pulse" : ""}`}
      />
      <span className="text-center">{message}</span>
      <a
        href="tel:0676346622"
        dir="ltr"
        className="px-3 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-white font-black inline-flex items-center gap-1.5"
      >
        <Phone className="w-3.5 h-3.5" /> 0676346622
      </a>
    </div>
  );
}
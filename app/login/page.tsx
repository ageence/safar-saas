"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Compass, Lock, Mail, Loader2, AlertCircle } from "lucide-react";
import { useLanguage, type Lang } from "@/components/language-provider";

function getSubscriptionErrorMessage(
  type: "SUSPENDED" | "EXPIRED" | "DISABLED",
  lang: Lang
) {
  const messages = {
    SUSPENDED: {
      fr: "Votre abonnement a été suspendu. Veuillez contacter le responsable au 0676346622.",
      ar: "تم إيقاف اشتراكك مؤقتاً. يرجى الاتصال بالمسؤول على الرقم 0676346622.",
      en: "Your subscription has been suspended. Please contact the administrator at 0676346622.",
    },
    EXPIRED: {
      fr: "Votre abonnement a expiré. Veuillez contacter le responsable au 0676346622 pour renouveler.",
      ar: "انتهت صلاحية اشتراكك. يرجى الاتصال بالمسؤول على الرقم 0676346622 للتجديد.",
      en: "Your subscription has expired. Please contact the administrator at 0676346622 to renew.",
    },
    DISABLED: {
      fr: "Ce compte a été désactivé par l'administrateur.",
      ar: "تم تعطيل هذا الحساب من طرف المدير.",
      en: "This account has been disabled by the administrator.",
    },
  };
  return messages[type][lang] || messages[type].fr;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, lang, setLang, dir } = useLanguage();

  const urlError = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    urlError === "SUSPENDED"
      ? getSubscriptionErrorMessage("SUSPENDED", lang)
      : urlError === "EXPIRED"
      ? getSubscriptionErrorMessage("EXPIRED", lang)
      : urlError === "DISABLED"
      ? getSubscriptionErrorMessage("DISABLED", lang)
      : null
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      setLoading(false);

      if (res?.url?.includes("error=SUSPENDED")) {
        setErrorMsg(getSubscriptionErrorMessage("SUSPENDED", lang));
        return;
      }
      if (res?.url?.includes("error=EXPIRED")) {
        setErrorMsg(getSubscriptionErrorMessage("EXPIRED", lang));
        return;
      }
      if (res?.url?.includes("error=DISABLED")) {
        setErrorMsg(getSubscriptionErrorMessage("DISABLED", lang));
        return;
      }

      if (!res || res.error) {
        setErrorMsg(t("loginErrorInvalid"));
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setLoading(false);
      setErrorMsg(t("loginErrorInvalid"));
    }
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-slate-950 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 md:p-10 shadow-2xl space-y-6">
        <div className="flex justify-end">
          <div className="flex bg-slate-950 border border-slate-800 p-1 rounded-xl text-xs font-black">
            {(["fr", "ar", "en"] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2.5 py-1 rounded-lg uppercase ${
                  lang === code
                    ? "bg-cyan-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto">
            <Compass className="w-8 h-8 text-cyan-400" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">
            SAFAR<span className="text-cyan-400 font-light">.PRO</span>
          </h1>
          <p className="text-slate-400 text-sm font-medium">{t("loginTitle")}</p>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-black uppercase text-slate-400">
              {t("loginIdentifier")}
            </label>
            <div className="relative mt-1.5">
              <Mail className="w-4 h-4 text-slate-500 absolute start-3.5 top-3.5" />
              <input
                required
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@safar.dz"
                className="w-full ps-10 pe-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-sm focus:border-cyan-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black uppercase text-slate-400">
              {t("loginPassword")}
            </label>
            <div className="relative mt-1.5">
              <Lock className="w-4 h-4 text-slate-500 absolute start-3.5 top-3.5" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full ps-10 pe-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-sm focus:border-cyan-500 outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? t("loading") : t("loginSubmit")}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <LoginFormContent />
    </Suspense>
  );
}
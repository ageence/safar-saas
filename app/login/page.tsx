"use client";

import { useState, useEffect, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import {
  Compass,
  Lock,
  Mail,
  Loader2,
  AlertCircle,
  Phone,
  MessageCircle,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { InventraFooter } from "@/components/inventra-brand";
import { getInventraWhatsAppUrl } from "@/lib/brand";

type LangCode = "fr" | "ar" | "en";
type LoginErrorCode = "SUSPENDED" | "EXPIRED" | "DISABLED" | "INVALID";

function detectErrorCode(
  ...sources: Array<string | null | undefined>
): LoginErrorCode | null {
  const raw = sources.filter(Boolean).join(" ").toUpperCase();
  if (!raw) return null;
  if (raw.includes("SUSPENDED")) return "SUSPENDED";
  if (raw.includes("EXPIRED")) return "EXPIRED";
  if (raw.includes("DISABLED")) return "DISABLED";
  return null;
}

const LOGIN_COPY: Record<
  LangCode,
  {
    title: string;
    identifier: string;
    password: string;
    submit: string;
    loading: string;
    whatsappSupport: string;
    waRenewMsg: string;
    errorTitles: Record<LoginErrorCode, string>;
    errors: Record<LoginErrorCode, string>;
  }
> = {
  fr: {
    title: "Connexion à votre espace agence",
    identifier: "Identifiant ou Email",
    password: "Mot de passe",
    submit: "Se connecter",
    loading: "Connexion...",
    whatsappSupport: "Support WhatsApp",
    waRenewMsg:
      "Bonjour Inventra Tech, mon abonnement SAFAR.PRO est expiré / suspendu et je souhaite le renouveler.",
    errorTitles: {
      SUSPENDED: "Abonnement suspendu",
      EXPIRED: "Abonnement expiré",
      DISABLED: "Compte désactivé",
      INVALID: "Connexion refusée",
    },
    errors: {
      SUSPENDED:
        "Votre abonnement a été suspendu. Vos données restent sauvegardées en sécurité. Contactez le support Inventra Tech au 0676 34 66 22 (+213 676 34 66 22) pour réactiver votre compte.",
      EXPIRED:
        "Votre abonnement a expiré. Vos données restent sauvegardées en sécurité. Contactez le support Inventra Tech au 0676 34 66 22 (+213 676 34 66 22) pour renouveler immédiatement.",
      DISABLED:
        "Ce compte a été désactivé par l'administrateur de votre agence.",
      INVALID: "Identifiant ou mot de passe incorrect.",
    },
  },
  ar: {
    title: "تسجيل الدخول إلى مساحة الوكالة",
    identifier: "اسم المستخدم أو البريد الإلكتروني",
    password: "كلمة المرور",
    submit: "تسجيل الدخول",
    loading: "جاري الدخول...",
    whatsappSupport: "الدعم عبر واتساب",
    waRenewMsg:
      "مرحباً Inventra Tech، اشتراكي في SAFAR.PRO منتهي أو موقوف وأريد تجديده.",
    errorTitles: {
      SUSPENDED: "الاشتراك موقوف مؤقتاً",
      EXPIRED: "انتهت صلاحية الاشتراك",
      DISABLED: "الحساب معطّل",
      INVALID: "فشل تسجيل الدخول",
    },
    errors: {
      SUSPENDED:
        "تم إيقاف اشتراكك مؤقتاً وجميع بياناتك محفوظة بأمان. يرجى الاتصال بالدعم Inventra Tech على الرقم 0676 34 66 22 (+213 676 34 66 22) لإعادة التفعيل.",
      EXPIRED:
        "انتهت صلاحية اشتراكك وجميع بياناتك محفوظة ولن تضيع. يرجى الاتصال بالدعم Inventra Tech على الرقم 0676 34 66 22 (+213 676 34 66 22) للتجديد فوراً.",
      DISABLED: "تم تعطيل هذا الحساب من طرف مدير الوكالة.",
      INVALID: "اسم المستخدم أو كلمة المرور غير صحيحة.",
    },
  },
  en: {
    title: "Sign in to your agency workspace",
    identifier: "Username or Email",
    password: "Password",
    submit: "Sign in",
    loading: "Signing in...",
    whatsappSupport: "WhatsApp Support",
    waRenewMsg:
      "Hello Inventra Tech, my SAFAR.PRO subscription is expired/suspended and I would like to renew it.",
    errorTitles: {
      SUSPENDED: "Subscription Suspended",
      EXPIRED: "Subscription Expired",
      DISABLED: "Account Disabled",
      INVALID: "Sign-in Failed",
    },
    errors: {
      SUSPENDED:
        "Your subscription has been suspended. Your data is safely preserved. Contact Inventra Tech support at 0676 34 66 22 (+213 676 34 66 22) to reactivate.",
      EXPIRED:
        "Your subscription has expired. Your data remains safe. Contact Inventra Tech support at 0676 34 66 22 (+213 676 34 66 22) to renew immediately.",
      DISABLED: "This account has been disabled by your agency administrator.",
      INVALID: "Invalid username or password.",
    },
  },
};

function LoginFormContent() {
  const searchParams = useSearchParams();
  const langCtx = useLanguage() as { lang?: string; setLang?: (l: any) => void };

  const [lang, setLocalLang] = useState<LangCode>("fr");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [errorCode, setErrorCode] = useState<LoginErrorCode | null>(() =>
    detectErrorCode(searchParams.get("error"), searchParams.get("code"))
  );

  useEffect(() => {
    const detected = detectErrorCode(
      searchParams.get("error"),
      searchParams.get("code")
    );
    if (detected) setErrorCode(detected);
  }, [searchParams]);

  useEffect(() => {
    const saved =
      (typeof window !== "undefined" &&
        (localStorage.getItem("safar_lang") || localStorage.getItem("lang"))) ||
      langCtx?.lang;
    if (saved === "fr" || saved === "ar" || saved === "en") {
      setLocalLang(saved);
      document.documentElement.lang = saved;
      document.documentElement.dir = saved === "ar" ? "rtl" : "ltr";
    }
  }, [langCtx?.lang]);

  const handleSelectLang = (code: LangCode) => {
    setLocalLang(code);
    if (typeof window !== "undefined") {
      localStorage.setItem("safar_lang", code);
      localStorage.setItem("lang", code);
      document.documentElement.lang = code;
      document.documentElement.dir = code === "ar" ? "rtl" : "ltr";
    }
    if (typeof langCtx?.setLang === "function") {
      langCtx.setLang(code);
    }
  };

  const copy = LOGIN_COPY[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";
  const isSubscriptionError =
    errorCode === "EXPIRED" || errorCode === "SUSPENDED";

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    const formData = new FormData(e.currentTarget);
    const submittedEmail = String(formData.get("email") || email).trim();
    const submittedPassword = String(formData.get("password") || password);

    if (!submittedEmail || !submittedPassword) {
      setErrorCode("INVALID");
      return;
    }

    setErrorCode(null);
    setLoading(true);

    try {
      const res = (await signIn("credentials", {
        email: submittedEmail,
        password: submittedPassword,
        redirect: false,
      })) as
        | {
            ok?: boolean;
            error?: string | null;
            code?: string | null;
            url?: string | null;
          }
        | undefined;

      const detected = detectErrorCode(res?.error, res?.code, res?.url);
      if (detected) {
        setLoading(false);
        setErrorCode(detected);
        return;
      }

      if (!res || res.error || res.ok === false) {
        setLoading(false);
        setErrorCode("INVALID");
        return;
      }

      // Navigation complète : contourne le cache App Router et envoie directement le nouveau cookie de session
      window.location.replace("/dashboard");
    } catch (err: any) {
      setLoading(false);
      const detected = detectErrorCode(err?.code, err?.message);
      setErrorCode(detected || "INVALID");
    }
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-slate-950 flex flex-col items-center justify-between p-4 pt-10"
    >
      <div className="w-full max-w-md my-auto bg-slate-900 border border-amber-400/20 rounded-[2.5rem] p-8 md:p-10 shadow-2xl space-y-6">
        <div className="flex justify-end">
          <div className="flex bg-slate-950 border border-slate-800 p-1 rounded-xl text-xs font-black">
            {(["fr", "ar", "en"] as LangCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleSelectLang(code)}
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

        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center mx-auto">
            <Compass className="w-8 h-8 text-amber-400" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">
            SAFAR<span className="text-amber-400 font-light">.PRO</span>
          </h1>
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-amber-400/90">
            by Inventra Tech
          </p>
          <p className="text-slate-400 text-sm font-medium pt-1">
            {copy.title}
          </p>
        </div>

        {errorCode && (
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isSubscriptionError
                ? "bg-rose-500/15 border-rose-500/40 text-rose-200"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-black text-sm text-white">
                  {copy.errorTitles[errorCode]}
                </p>
                <p className="font-bold leading-relaxed">
                  {copy.errors[errorCode]}
                </p>
              </div>
            </div>

            {isSubscriptionError && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <a
                  href="tel:0676346622"
                  dir="ltr"
                  className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>0676 34 66 22</span>
                </a>
                <a
                  href={getInventraWhatsAppUrl(copy.waRenewMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{copy.whatsappSupport}</span>
                </a>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-black uppercase text-slate-400">
              {copy.identifier}
            </label>
            <div className="relative mt-1.5">
              <Mail className="w-4 h-4 text-slate-500 absolute start-3.5 top-3.5" />
              <input
                required
                name="email"
                type="text"
                autoComplete="username"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@safar.dz"
                className={`w-full ps-10 pe-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-sm focus:border-amber-400 outline-none ${
                  lang === "ar" ? "text-right" : "text-left"
                }`}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-black uppercase text-slate-400">
              {copy.password}
            </label>
            <div className="relative mt-1.5">
              <Lock className="w-4 h-4 text-slate-500 absolute start-3.5 top-3.5" />
              <input
                required
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full ps-10 pe-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-sm focus:border-amber-400 outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-70 text-slate-950 font-black rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? copy.loading : copy.submit}
          </button>
        </form>
      </div>

      <div className="w-full mt-6">
        <InventraFooter variant="compact" lang={lang} />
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
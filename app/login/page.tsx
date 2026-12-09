"use client";

import { useState, useEffect, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Compass, Lock, Mail, Loader2, AlertCircle } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { InventraFooter } from "@/components/inventra-brand";

type LangCode = "fr" | "ar" | "en";
type LoginErrorCode = "SUSPENDED" | "EXPIRED" | "DISABLED" | "INVALID";

const LOGIN_COPY: Record<
  LangCode,
  {
    title: string;
    identifier: string;
    password: string;
    submit: string;
    loading: string;
    errors: Record<LoginErrorCode, string>;
  }
> = {
  fr: {
    title: "Connexion à votre espace agence",
    identifier: "Identifiant ou Email",
    password: "Mot de passe",
    submit: "Se connecter",
    loading: "Connexion...",
    errors: {
      SUSPENDED:
        "Votre abonnement a été suspendu. Veuillez contacter Inventra Tech au +213 676 34 66 22.",
      EXPIRED:
        "Votre abonnement a expiré. Veuillez contacter Inventra Tech au +213 676 34 66 22 pour renouveler.",
      DISABLED: "Ce compte a été désactivé par l'administrateur.",
      INVALID: "Identifiant ou mot de passe incorrect.",
    },
  },
  ar: {
    title: "تسجيل الدخول إلى مساحة الوكالة",
    identifier: "اسم المستخدم أو البريد الإلكتروني",
    password: "كلمة المرور",
    submit: "تسجيل الدخول",
    loading: "جاري الدخول...",
    errors: {
      SUSPENDED:
        "تم إيقاف اشتراكك مؤقتاً. يرجى الاتصال بـ Inventra Tech على الرقم +213 676 34 66 22.",
      EXPIRED:
        "انتهت صلاحية اشتراكك. يرجى الاتصال بـ Inventra Tech على الرقم +213 676 34 66 22 للتجديد.",
      DISABLED: "تم تعطيل هذا الحساب من طرف المدير.",
      INVALID: "اسم المستخدم أو كلمة المرور غير صحيحة.",
    },
  },
  en: {
    title: "Sign in to your agency workspace",
    identifier: "Username or Email",
    password: "Password",
    submit: "Sign in",
    loading: "Signing in...",
    errors: {
      SUSPENDED:
        "Your subscription has been suspended. Please contact Inventra Tech at +213 676 34 66 22.",
      EXPIRED:
        "Your subscription has expired. Please contact Inventra Tech at +213 676 34 66 22 to renew.",
      DISABLED: "This account has been disabled by the administrator.",
      INVALID: "Invalid username or password.",
    },
  },
};

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const langCtx = useLanguage() as { lang?: string; setLang?: (l: any) => void };

  const [lang, setLocalLang] = useState<LangCode>("fr");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const urlError = searchParams.get("error");
  const [errorCode, setErrorCode] = useState<LoginErrorCode | null>(
    urlError === "SUSPENDED"
      ? "SUSPENDED"
      : urlError === "EXPIRED"
      ? "EXPIRED"
      : urlError === "DISABLED"
      ? "DISABLED"
      : null
  );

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
  const errorMsg = errorCode ? copy.errors[errorCode] : null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCode(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      setLoading(false);

      if (res?.url?.includes("error=SUSPENDED")) {
        setErrorCode("SUSPENDED");
        return;
      }
      if (res?.url?.includes("error=EXPIRED")) {
        setErrorCode("EXPIRED");
        return;
      }
      if (res?.url?.includes("error=DISABLED")) {
        setErrorCode("DISABLED");
        return;
      }

      if (!res || res.error) {
        setErrorCode("INVALID");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setLoading(false);
      setErrorCode("INVALID");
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

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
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
                type="text"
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
                type="password"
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
            className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15"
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
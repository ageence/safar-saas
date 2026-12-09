"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Phone,
  Mail,
  MessageCircle,
  X,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { INVENTRA_BRAND, getInventraWhatsAppUrl } from "@/lib/brand";
import { useLanguage, type Lang } from "@/components/language-provider";

const BRAND_I18N: Record<
  Lang,
  {
    supportTooltip: string;
    supportShort: string;
    developedBy: string;
    waDefaultMsg: string;
    waSupportBtn: string;
    phoneLabel: string;
    emailLabel: string;
    followUs: string;
    poweredBy: string;
    editedVia: string;
  }
> = {
  fr: {
    supportTooltip: "Support & À propos — Safar by Inventra Tech",
    supportShort: "Safar • Support & Contact",
    developedBy: INVENTRA_BRAND.developedBy,
    waDefaultMsg:
      "Bonjour Inventra Tech, j'ai besoin d'assistance technique sur Safar.",
    waSupportBtn: "Contacter le Support WhatsApp",
    phoneLabel: "Téléphone",
    emailLabel: "Email",
    followUs: "Suivez Inventra Tech",
    poweredBy: "Propulsé par",
    editedVia: "Édité via",
  },
  ar: {
    supportTooltip: "الدعم الفني ومعلومات — Safar by Inventra Tech",
    supportShort: "Safar • الدعم والتواصل",
    developedBy: "تطوير وإنجاز شركة Inventra Tech",
    waDefaultMsg: "مرحباً Inventra Tech، أحتاج إلى مساعدة تقنية في نظام Safar.",
    waSupportBtn: "التواصل مع الدعم عبر واتساب",
    phoneLabel: "الهاتف",
    emailLabel: "البريد الإلكتروني",
    followUs: "تابعوا Inventra Tech",
    poweredBy: "مدعوم بواسطة",
    editedVia: "صادر عبر",
  },
  en: {
    supportTooltip: "Support & About — Safar by Inventra Tech",
    supportShort: "Safar • Support & Contact",
    developedBy: "Developed by Inventra Tech",
    waDefaultMsg:
      "Hello Inventra Tech, I need technical support on Safar.",
    waSupportBtn: "Contact WhatsApp Support",
    phoneLabel: "Phone",
    emailLabel: "Email",
    followUs: "Follow Inventra Tech",
    poweredBy: "Powered by",
    editedVia: "Issued via",
  },
};

function FacebookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3z" />
    </svg>
  );
}

function InstagramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

/**
 * Badge clair & doré pour la sidebar + Modal Support & Réseaux Inventra Tech (FR / AR / EN)
 */
export function InventraSidebarBadge({
  collapsed = false,
}: {
  collapsed?: boolean;
}) {
  const { lang, dir } = useLanguage();
  const t = BRAND_I18N[lang] || BRAND_I18N.fr;
  const isAr = lang === "ar";

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={t.supportTooltip}
        className={`w-full group rounded-2xl border border-amber-200/90 dark:border-amber-500/30 bg-gradient-to-r from-amber-50 via-white to-orange-50/60 dark:from-[#0a1628] dark:via-[#0f1f38] dark:to-amber-950/30 hover:border-amber-400 dark:hover:border-amber-400/60 hover:shadow-md transition-all text-start shadow-sm ${
          collapsed ? "p-2.5 flex items-center justify-center" : "p-3.5"
        }`}
      >
        {collapsed ? (
          <Sparkles className="w-5 h-5 text-amber-500 group-hover:scale-110 transition-transform" />
        ) : (
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-white flex items-center justify-center shadow-sm shadow-amber-500/25 flex-shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-black uppercase tracking-wider text-slate-800 dark:text-amber-400 truncate">
                  {INVENTRA_BRAND.companyName}
                </span>
                <p className="text-[11px] font-bold text-amber-700/90 dark:text-slate-300 mt-0.5 truncate">
                  {t.supportShort}
                </p>
              </div>
            </div>
            <ChevronRight
              className={`w-4 h-4 text-amber-500 group-hover:translate-x-0.5 transition-transform flex-shrink-0 ${
                isAr ? "rotate-180" : ""
              }`}
            />
          </div>
        )}
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            dir={dir}
            className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#0a1628] border border-amber-200/80 dark:border-amber-500/30 text-slate-800 dark:text-white shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* EN-TÊTE CLAIR & DORÉ */}
              <div className="relative p-6 border-b border-amber-100 dark:border-slate-800 bg-gradient-to-br from-amber-50 via-white to-orange-50/70 dark:from-[#0f203b] dark:via-[#0a1628] dark:to-amber-950/20">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="absolute top-5 end-5 p-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-500 dark:text-slate-300 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/25">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                      {INVENTRA_BRAND.fullName}
                    </h3>
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                      {t.developedBy}
                    </p>
                  </div>
                </div>
              </div>

              {/* CONTACTS DIRECTS */}
              <div className="p-6 space-y-4">
                <a
                  href={getInventraWhatsAppUrl(t.waDefaultMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-amber-500/20"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>{t.waSupportBtn}</span>
                </a>

                <div className="space-y-2.5">
                  <a
                    href={INVENTRA_BRAND.phoneHref}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#040b16] border border-slate-200/80 dark:border-slate-800 hover:border-amber-400 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Phone className="w-4 h-4 text-amber-500" />
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {t.phoneLabel}
                      </span>
                    </div>
                    <span
                      className="text-sm font-black text-slate-900 dark:text-white"
                      dir="ltr"
                    >
                      {INVENTRA_BRAND.phoneDisplay}
                    </span>
                  </a>

                  <a
                    href={INVENTRA_BRAND.emailHref}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#040b16] border border-slate-200/80 dark:border-slate-800 hover:border-amber-400 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-amber-500" />
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {t.emailLabel}
                      </span>
                    </div>
                    <span
                      dir="ltr"
                      className="text-sm font-bold text-slate-900 dark:text-white"
                    >
                      {INVENTRA_BRAND.email}
                    </span>
                  </a>
                </div>

                {/* RÉSEAUX SOCIAUX */}
                <div>
                  <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2.5">
                    {t.followUs}
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    <a
                      href={INVENTRA_BRAND.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#040b16] border border-slate-200/80 dark:border-slate-800 hover:border-amber-400 flex flex-col items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
                    >
                      <FacebookIcon className="w-5 h-5 text-amber-500" />
                      <span className="text-[11px] font-black">Facebook</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                        {INVENTRA_BRAND.facebookLabel}
                      </span>
                    </a>

                    <a
                      href={INVENTRA_BRAND.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#040b16] border border-slate-200/80 dark:border-slate-800 hover:border-amber-400 flex flex-col items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
                    >
                      <InstagramIcon className="w-5 h-5 text-amber-500" />
                      <span className="text-[11px] font-black">Instagram</span>
                      <span
                        dir="ltr"
                        className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-full"
                      >
                        @{INVENTRA_BRAND.instagramLabel}
                      </span>
                    </a>

                    <a
                      href={INVENTRA_BRAND.tiktokUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#040b16] border border-slate-200/80 dark:border-slate-800 hover:border-amber-400 flex flex-col items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-300 transition-colors"
                    >
                      <TikTokIcon className="w-5 h-5 text-amber-500" />
                      <span className="text-[11px] font-black">TikTok</span>
                      <span
                        dir="ltr"
                        className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-full"
                      >
                        @{INVENTRA_BRAND.tiktokLabel}
                      </span>
                    </a>
                  </div>
                </div>

                <p className="text-center text-[11px] font-bold text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  {INVENTRA_BRAND.copyright}
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

/**
 * Footer complet ou compact pour les pages publiques, login et page d'accueil (FR / AR / EN)
 */
export function InventraFooter({
  variant = "dark",
  showFullContact = true,
  lang: propLang,
}: {
  variant?: "dark" | "light" | "compact";
  showFullContact?: boolean;
  lang?: Lang;
}) {
  const { lang: ctxLang } = useLanguage();
  const activeLang: Lang = propLang || ctxLang || "fr";
  const t = BRAND_I18N[activeLang] || BRAND_I18N.fr;
  const dir = activeLang === "ar" ? "rtl" : "ltr";

  if (variant === "compact") {
    return (
      <footer
        dir={dir}
        className="w-full py-5 px-4 text-center space-y-2.5 text-xs text-slate-400"
      >
        <div className="flex flex-wrap items-center justify-center gap-2 font-bold">
          <span>{t.poweredBy}</span>
          <span className="text-amber-400 font-black">
            {INVENTRA_BRAND.fullName}
          </span>
          <span>•</span>
          <a
            href={INVENTRA_BRAND.phoneHref}
            className="hover:text-amber-300 transition-colors"
            dir="ltr"
          >
            {INVENTRA_BRAND.phoneDisplay}
          </a>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href={INVENTRA_BRAND.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-amber-300 transition-colors font-bold"
          >
            <FacebookIcon className="w-3.5 h-3.5" />{" "}
            {INVENTRA_BRAND.facebookLabel}
          </a>
          <a
            href={INVENTRA_BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-amber-300 transition-colors font-bold"
            dir="ltr"
          >
            <InstagramIcon className="w-3.5 h-3.5" /> @
            {INVENTRA_BRAND.instagramLabel}
          </a>
          <a
            href={INVENTRA_BRAND.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-amber-300 transition-colors font-bold"
            dir="ltr"
          >
            <TikTokIcon className="w-3.5 h-3.5" /> @{INVENTRA_BRAND.tiktokLabel}
          </a>
        </div>
        <p className="text-[11px] opacity-75">{INVENTRA_BRAND.copyright}</p>
      </footer>
    );
  }

  const isLight = variant === "light";

  return (
    <footer
      dir={dir}
      className={`w-full mt-12 border-t ${
        isLight
          ? "border-slate-200 bg-white text-slate-800"
          : "border-amber-400/15 bg-slate-950/95 text-slate-200"
      }`}
    >
      <div className="max-w-5xl mx-auto px-6 py-8 flex flex-col items-center text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-400/40 bg-amber-400/15">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span
            className={`text-xs font-black tracking-wide ${
              isLight ? "text-slate-900" : "text-amber-300"
            }`}
          >
            {INVENTRA_BRAND.fullName}
          </span>
        </div>

        <p
          className={`text-xs font-bold ${
            isLight ? "text-slate-700" : "text-slate-300"
          }`}
        >
          {t.developedBy}
        </p>

        {showFullContact && (
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-bold">
            <a
              href={getInventraWhatsAppUrl(t.waDefaultMsg)}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-colors ${
                isLight
                  ? "bg-slate-100 border-slate-200 text-slate-900 hover:border-amber-400"
                  : "bg-slate-900 border-slate-800 text-slate-100 hover:text-amber-400"
              }`}
              dir="ltr"
            >
              <Phone className="w-3.5 h-3.5 text-amber-500" />
              {INVENTRA_BRAND.phoneDisplay}
            </a>
            <a
              href={INVENTRA_BRAND.emailHref}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-colors ${
                isLight
                  ? "bg-slate-100 border-slate-200 text-slate-900 hover:border-amber-400"
                  : "bg-slate-900 border-slate-800 text-slate-100 hover:text-amber-400"
              }`}
              dir="ltr"
            >
              <Mail className="w-3.5 h-3.5 text-amber-500" />
              {INVENTRA_BRAND.email}
            </a>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <a
            href={INVENTRA_BRAND.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              isLight
                ? "bg-slate-100 border-slate-300 hover:border-amber-500 text-slate-900"
                : "bg-slate-900 border-slate-700 hover:border-amber-400/50 text-slate-100"
            }`}
          >
            <FacebookIcon className="w-3.5 h-3.5 text-amber-500" />
            <span>Facebook : {INVENTRA_BRAND.facebookLabel}</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>

          <a
            href={INVENTRA_BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              isLight
                ? "bg-slate-100 border-slate-300 hover:border-amber-500 text-slate-900"
                : "bg-slate-900 border-slate-700 hover:border-amber-400/50 text-slate-100"
            }`}
          >
            <InstagramIcon className="w-3.5 h-3.5 text-amber-500" />
            <span dir="ltr">Instagram : @{INVENTRA_BRAND.instagramLabel}</span>
          </a>

          <a
            href={INVENTRA_BRAND.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              isLight
                ? "bg-slate-100 border-slate-300 hover:border-amber-500 text-slate-900"
                : "bg-slate-900 border-slate-700 hover:border-amber-400/50 text-slate-100"
            }`}
          >
            <TikTokIcon className="w-3.5 h-3.5 text-amber-500" />
            <span dir="ltr">TikTok : @{INVENTRA_BRAND.tiktokLabel}</span>
          </a>
        </div>

        <p
          className={`text-[11px] font-semibold pt-2 ${
            isLight ? "text-slate-600" : "text-slate-400"
          }`}
        >
          {INVENTRA_BRAND.copyright}
        </p>
      </div>
    </footer>
  );
}

/**
 * Signature discrète en bas de page pour tous les PDF / Impressions A4
 */
export function InventraPrintFooter() {
  return (
    <div className="mt-8 pt-2 border-t border-gray-300 text-center text-[9px] text-gray-500">
      <strong>{INVENTRA_BRAND.fullName}</strong> • {INVENTRA_BRAND.phoneDisplay} •{" "}
      {INVENTRA_BRAND.email} • IG/TikTok : @{INVENTRA_BRAND.instagramLabel}
    </div>
  );
}
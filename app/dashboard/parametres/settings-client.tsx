"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  Settings,
  MessageSquare,
  Globe,
  CheckCircle2,
  Moon,
  Sun,
  Monitor,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { updateAgency } from "./actions";
import { useLanguage } from "@/components/language-provider";
import { Language } from "@/lib/i18n/dictionaries";
import {
  formatAgencyAddress,
  extractAgencySocials,
} from "@/lib/agency-address";

export default function SettingsClient({ agency }: { agency: any }) {
  const { lang, setLang, t, tr } = useLanguage();
  const isAr = lang === "ar";
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const languages = [
    { code: "fr", name: "Français", flag: "🇫🇷" },
    { code: "en", name: "English", flag: "🇬🇧" },
    { code: "ar", name: "العربية", flag: "🇩🇿" },
  ];

  if (!mounted) return null;

  const cleanAddress = formatAgencyAddress(agency?.address);
  const socials = extractAgencySocials(agency?.address);

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className={`space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700 pb-12 w-full max-w-5xl mx-auto ${
        isAr ? "text-right" : "text-left"
      }`}
    >
      {/* HEADER SETTINGS */}
      <div>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
          {t("settingsTitle")}
        </h1>
        <p className="text-slate-500 dark:text-slate-300 font-medium mt-2">
          {t("settingsDesc")}
        </p>
      </div>

      <Tabs defaultValue="general" className="w-full" dir={isAr ? "rtl" : "ltr"}>
        <div className="w-full overflow-hidden mb-8">
          <TabsList className="flex w-full overflow-x-auto no-scrollbar bg-slate-100/50 dark:bg-slate-900/50 p-2 rounded-3xl gap-2 h-auto justify-start border border-slate-200/50 dark:border-slate-800/50">
            <TabsTrigger
              value="general"
              className="whitespace-nowrap rounded-2xl px-6 py-3 font-bold data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-md dark:data-[state=active]:shadow-slate-900/50 data-[state=active]:text-cyan-600 dark:data-[state=active]:text-cyan-400 transition-all text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
            >
              {t("tabGeneral")}
            </TabsTrigger>
            <TabsTrigger
              value="apparence"
              className="whitespace-nowrap rounded-2xl px-6 py-3 font-bold data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-md dark:data-[state=active]:shadow-slate-900/50 data-[state=active]:text-indigo-600 dark:data-[state=active]:text-indigo-400 transition-all text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
            >
              {t("appearance")}
            </TabsTrigger>
            <TabsTrigger
              value="langue"
              className="whitespace-nowrap rounded-2xl px-6 py-3 font-bold data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-md dark:data-[state=active]:shadow-slate-900/50 data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 transition-all text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
            >
              {t("tabLang")}
            </TabsTrigger>
            <TabsTrigger
              value="automatisations"
              className="whitespace-nowrap rounded-2xl px-6 py-3 font-bold data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-md dark:data-[state=active]:shadow-slate-900/50 data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 transition-all text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
            >
              {t("tabAuto")}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ONGLET GÉNÉRAL */}
        <TabsContent value="general" className="mt-0">
          <div className="glass-promax p-8 md:p-10 rounded-[2.5rem]">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-4 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 rounded-2xl border border-transparent dark:border-cyan-500/20">
                <Settings className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-800 dark:text-white">
                  {t("agencyProfile")}
                </h2>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-1">
                  {t("agencyDesc")}
                </p>
              </div>
            </div>

            <form action={updateAgency} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="text-xs font-black text-slate-400 dark:text-slate-400 uppercase tracking-widest">
                    {t("agencyName")}
                  </label>
                  <input
                    name="name"
                    defaultValue={agency?.name}
                    className="w-full bg-slate-50/50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#172542] rounded-2xl px-5 py-4 text-slate-800 dark:text-white font-bold focus:ring-2 focus:ring-cyan-500 outline-none transition-all hover:bg-white dark:hover:bg-[#13213c]"
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-black text-slate-400 dark:text-slate-400 uppercase tracking-widest">
                    {t("phoneMain")}
                  </label>
                  <input
                    name="phone"
                    defaultValue={agency?.phone || ""}
                    dir="ltr"
                    className={`w-full bg-slate-50/50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#172542] rounded-2xl px-5 py-4 text-slate-800 dark:text-white font-bold focus:ring-2 focus:ring-cyan-500 outline-none transition-all hover:bg-white dark:hover:bg-[#13213c] ${
                      isAr ? "text-right" : "text-left"
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-black text-slate-400 dark:text-slate-400 uppercase tracking-widest">
                  {t("address")}
                </label>
                <input
                  name="address"
                  defaultValue={cleanAddress}
                  className="w-full bg-slate-50/50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#172542] rounded-2xl px-5 py-4 text-slate-800 dark:text-white font-bold focus:ring-2 focus:ring-cyan-500 outline-none transition-all hover:bg-white dark:hover:bg-[#13213c]"
                />
              </div>

              {/* RÉSEAUX SOCIAUX DE L'AGENCE */}
              <div className="pt-6 border-t border-slate-200/70 dark:border-slate-800/70 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl">
                    <Share2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-800 dark:text-white">
                      {tr(
                        "Réseaux Sociaux de l'Agence",
                        "حسابات التواصل الاجتماعي للوكالة",
                        "Agency Social Networks"
                      )}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {tr(
                        "Affichés automatiquement sur votre Site Vitrine et pré-remplis dans le Studio Promo.",
                        "تظهر تلقائياً في موقع الوكالة وتُملأ تلقائياً في ستوديو الإعلانات.",
                        "Automatically displayed on your Storefront and pre-filled in Promo Studio."
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Facebook */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      {tr(
                        "Facebook — Nom de la page",
                        "فيسبوك — اسم الصفحة",
                        "Facebook — Page Name"
                      )}
                    </label>
                    <input
                      name="facebookName"
                      defaultValue={socials.facebookName}
                      placeholder={tr(
                        "Ex: Safar Voyages",
                        "مثال: وكالة سفر",
                        "e.g. Safar Travel"
                      )}
                      className="w-full bg-slate-50/50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#172542] rounded-2xl px-4 py-3.5 text-slate-800 dark:text-white font-bold text-sm focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      {tr("Facebook — Lien", "فيسبوك — الرابط", "Facebook — Link")}
                    </label>
                    <input
                      name="facebookUrl"
                      defaultValue={socials.facebookUrl}
                      dir="ltr"
                      placeholder="https://facebook.com/your-page"
                      className="w-full bg-slate-50/50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#172542] rounded-2xl px-4 py-3.5 text-slate-800 dark:text-white font-bold text-sm focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
                    />
                  </div>

                  {/* Instagram */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      {tr(
                        "Instagram — Nom / @compte",
                        "إنستغرام — اسم الحساب",
                        "Instagram — Handle"
                      )}
                    </label>
                    <input
                      name="instagramName"
                      defaultValue={socials.instagramName}
                      dir="ltr"
                      placeholder="@your_agency"
                      className="w-full bg-slate-50/50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#172542] rounded-2xl px-4 py-3.5 text-slate-800 dark:text-white font-bold text-sm focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      {tr("Instagram — Lien", "إنستغرام — الرابط", "Instagram — Link")}
                    </label>
                    <input
                      name="instagramUrl"
                      defaultValue={socials.instagramUrl}
                      dir="ltr"
                      placeholder="https://instagram.com/your_agency"
                      className="w-full bg-slate-50/50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#172542] rounded-2xl px-4 py-3.5 text-slate-800 dark:text-white font-bold text-sm focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
                    />
                  </div>

                  {/* TikTok */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      {tr(
                        "TikTok — Nom / @compte",
                        "تيك توك — اسم الحساب",
                        "TikTok — Handle"
                      )}
                    </label>
                    <input
                      name="tiktokName"
                      defaultValue={socials.tiktokName}
                      dir="ltr"
                      placeholder="@your_agency"
                      className="w-full bg-slate-50/50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#172542] rounded-2xl px-4 py-3.5 text-slate-800 dark:text-white font-bold text-sm focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      {tr("TikTok — Lien", "تيك توك — الرابط", "TikTok — Link")}
                    </label>
                    <input
                      name="tiktokUrl"
                      defaultValue={socials.tiktokUrl}
                      dir="ltr"
                      placeholder="https://tiktok.com/@your_agency"
                      className="w-full bg-slate-50/50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#172542] rounded-2xl px-4 py-3.5 text-slate-800 dark:text-white font-bold text-sm focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/50 mt-8">
                <Button
                  type="submit"
                  className="bg-slate-900 dark:bg-cyan-600 hover:bg-cyan-600 dark:hover:bg-cyan-500 text-white font-bold rounded-2xl px-8 h-14 shadow-lg transition-all text-lg border border-transparent dark:border-cyan-500/50"
                >
                  {t("update")}
                </Button>
              </div>
            </form>
          </div>
        </TabsContent>

        {/* ONGLET APPARENCE */}
        <TabsContent value="apparence" className="mt-0">
          <div className="glass-promax p-8 md:p-10 rounded-[2.5rem]">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-4 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl border border-transparent dark:border-indigo-500/20">
                <Monitor className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-800 dark:text-white">
                  {t("appearance")}
                </h2>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-1">
                  {t("themeDesc")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`p-1 rounded-[2rem] border-4 transition-all text-left ${
                  theme === "light"
                    ? "border-indigo-500 shadow-xl shadow-indigo-500/20"
                    : "border-transparent hover:border-slate-200 dark:hover:border-slate-700/50"
                }`}
              >
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-[1.7rem] p-6 h-full flex flex-col items-center justify-center gap-4 relative overflow-hidden transition-colors border border-transparent dark:border-slate-800">
                  {theme === "light" && (
                    <div className="absolute top-4 right-4 bg-indigo-500 text-white p-1 rounded-full">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  )}
                  <div className="w-20 h-20 rounded-full bg-white dark:bg-slate-800 shadow-md dark:shadow-none flex items-center justify-center border border-slate-100 dark:border-slate-700">
                    <Sun className="w-10 h-10 text-amber-500" />
                  </div>
                  <span className="font-black text-xl text-slate-800 dark:text-white">
                    {t("lightMode")}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`p-1 rounded-[2rem] border-4 transition-all text-left ${
                  theme === "dark"
                    ? "border-indigo-500 shadow-xl shadow-indigo-500/20"
                    : "border-transparent hover:border-slate-200 dark:hover:border-slate-700/50"
                }`}
              >
                <div className="bg-slate-900 dark:bg-[#0a1120] rounded-[1.7rem] p-6 h-full flex flex-col items-center justify-center gap-4 relative overflow-hidden transition-colors border border-slate-800 dark:border-[#172542]">
                  {theme === "dark" && (
                    <div className="absolute top-4 right-4 bg-indigo-500 text-white p-1 rounded-full">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  )}
                  <div className="w-20 h-20 rounded-full bg-slate-800 dark:bg-[#13213c] shadow-inner flex items-center justify-center border border-slate-700 dark:border-[#1e335b]">
                    <Moon className="w-10 h-10 text-indigo-400" />
                  </div>
                  <span className="font-black text-xl text-white">
                    {t("darkMode")}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </TabsContent>

        {/* ONGLET LANGUES */}
        <TabsContent value="langue" className="mt-0">
          <div className="glass-promax p-8 md:p-10 rounded-[2.5rem]">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl border border-transparent dark:border-emerald-500/20">
                <Globe className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-800 dark:text-white">
                  {t("languageTitle")}
                </h2>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-1">
                  {t("languageDesc")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {languages.map((l) => {
                const isActive = lang === l.code;
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLang(l.code as Language)}
                    className={`relative p-8 rounded-[2rem] border-2 transition-all flex flex-col items-center justify-center text-center gap-4 active:scale-95 ${
                      isActive
                        ? "border-emerald-500 bg-emerald-50/30 dark:bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
                        : "border-slate-100 dark:border-slate-800 bg-white dark:bg-[#0a1120] hover:border-emerald-200 dark:hover:border-[#1e335b]"
                    }`}
                  >
                    {isActive && (
                      <div
                        className={`absolute top-4 ${
                          isAr ? "left-4" : "right-4"
                        } bg-emerald-500 text-white p-1 rounded-full shadow-md`}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                    )}
                    <span className="text-5xl">{l.flag}</span>
                    <h3
                      className={`font-black text-2xl ${
                        isActive
                          ? "text-emerald-900 dark:text-emerald-400"
                          : "text-slate-800 dark:text-white"
                      }`}
                    >
                      {l.name}
                    </h3>
                  </button>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* ONGLET AUTOMATISATIONS */}
        <TabsContent value="automatisations" className="mt-0">
          <div className="glass-promax p-8 md:p-10 rounded-[2.5rem]">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-4 bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-2xl border border-transparent dark:border-purple-500/20">
                <MessageSquare className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-800 dark:text-white">
                  {t("waIntegration")}
                </h2>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-1">
                  {t("waDesc")}
                </p>
              </div>
            </div>

            <div className="bg-slate-900 dark:bg-[#0a1120] p-6 rounded-3xl border border-slate-800 dark:border-[#172542] text-sm space-y-4 shadow-xl">
              <div
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white/5 rounded-2xl border border-white/10 ${
                  isAr ? "flex-row-reverse" : ""
                }`}
              >
                <span className="font-bold text-slate-400">{t("waUrl")}</span>
                <code
                  className="text-emerald-400 font-mono bg-emerald-400/10 px-4 py-2 rounded-xl"
                  dir="ltr"
                >
                  https://ton-domaine.com/api/webhooks/whatsapp
                </code>
              </div>
              <div
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white/5 rounded-2xl border border-white/10 ${
                  isAr ? "flex-row-reverse" : ""
                }`}
              >
                <span className="font-bold text-slate-400">{t("waToken")}</span>
                <code
                  className="text-purple-400 font-mono bg-purple-400/10 px-4 py-2 rounded-xl"
                  dir="ltr"
                >
                  safar_saas_secure_token
                </code>
              </div>
            </div>
            <div className="text-sm font-bold text-slate-400 dark:text-slate-400 mt-6 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>{" "}
              {t("waInfo")}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
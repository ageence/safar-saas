"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Users,
  PlaneTakeoff,
  FileText,
  Wallet,
  Settings,
  LogOut,
  Compass,
  Menu,
  Sparkles,
  Moon,
  Receipt,
  CreditCard,
  PhoneCall,
  BusFront,
  Handshake,
  ShieldCheck,
  Lock,
  Calculator,
  FileCheck,
  CalendarClock,
  Megaphone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useLanguage } from "@/components/language-provider";
import { InventraSidebarBadge } from "@/components/inventra-brand";
import { ShareStorefrontButton } from "@/components/share-storefront-button";
import {
  isAdminRole,
  hasModuleAccess,
  canAccessPathname,
  extractCleanPermissions,
} from "@/lib/modules-registry";
import { pingPresenceAction } from "@/app/actions/team";
import { signOutAction } from "./actions";

type NavItem = {
  key: string;
  name: string;
  href: string;
  icon: any;
  color: string;
  bg: string;
  exact?: boolean;
};

type NavGroup = {
  id: string;
  title: string;
  items: NavItem[];
};

export default function LayoutClient({
  children,
  session,
}: {
  children: React.ReactNode;
  session: any;
}) {
  const { t, tr, lang } = useLanguage();
  const pathname = usePathname();
  const currentLang = String(lang);
  const isAr = currentLang === "ar";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userRole = (session?.user as any)?.role as string | undefined;
  const isAdmin = isAdminRole(userRole);
  const userPermissions = useMemo(
    () => extractCleanPermissions((session?.user as any)?.permissions),
    [session]
  );

  // Ferme automatiquement le menu mobile lors d'un changement de page
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (
        localStorage.theme === "dark" ||
        (!("theme" in localStorage) &&
          window.matchMedia("(prefers-color-scheme: dark)").matches)
      ) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }
  }, []);

  // Heartbeat présence En ligne / Hors ligne toutes les 30 secondes
  useEffect(() => {
    pingPresenceAction();
    const timer = setInterval(() => {
      pingPresenceAction();
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const navGroups: NavGroup[] = [
    {
      id: "overview",
      title: tr("Pilotage", "لوحة القيادة", "Overview"),
      items: [
        {
          key: "dashboard",
          name: t("dashboard"),
          href: "/dashboard",
          icon: LayoutDashboard,
          color: "text-blue-500",
          bg: "bg-blue-50 dark:bg-blue-500/10",
          exact: true,
        },
      ],
    },
    {
      id: "crm",
      title: tr("Clients & Suivi", "الزبائن والمتابعة", "Clients & CRM"),
      items: [
        {
          key: "clients",
          name: t("clients"),
          href: "/dashboard/clients",
          icon: Users,
          color: "text-emerald-500",
          bg: "bg-emerald-50 dark:bg-emerald-500/10",
        },
        {
          key: "crm",
          name: tr("CRM & Rappels", "إدارة العملاء CRM", "CRM & Reminders"),
          href: "/dashboard/crm",
          icon: PhoneCall,
          color: "text-cyan-500",
          bg: "bg-cyan-50 dark:bg-cyan-500/10",
          exact: true,
        },
        {
          key: "crm",
          name: tr("Calendrier & Alertes", "التقويم والتنبيهات", "Calendar & Alerts"),
          href: "/dashboard/crm/calendrier",
          icon: CalendarClock,
          color: "text-rose-500",
          bg: "bg-rose-50 dark:bg-rose-500/10",
        },
      ],
    },
    {
      id: "operations",
      title: tr("Production & Opérations", "الرحلات والعمليات", "Trips & Operations"),
      items: [
        {
          key: "offres",
          name: t("voyages"),
          href: "/dashboard/offres",
          icon: PlaneTakeoff,
          color: "text-orange-500",
          bg: "bg-orange-50 dark:bg-orange-500/10",
        },
        {
          key: "omra",
          name: tr("Omra & Hajj", "العمرة والحج", "Umrah & Hajj"),
          href: "/dashboard/omra",
          icon: Moon,
          color: "text-amber-500",
          bg: "bg-amber-50 dark:bg-amber-500/10",
        },
        {
          key: "visas",
          name: t("visas"),
          href: "/dashboard/visas",
          icon: FileText,
          color: "text-purple-500",
          bg: "bg-purple-50 dark:bg-purple-500/10",
        },
        {
          key: "outils",
          name: tr("Plan Bus & WhatsApp", "مخطط الحافلة وواتساب", "Bus Plan & WhatsApp"),
          href: "/dashboard/outils",
          icon: BusFront,
          color: "text-lime-600",
          bg: "bg-lime-50 dark:bg-lime-500/10",
        },
      ],
    },
    {
      id: "finance",
      title: tr("Finances & Caisse", "المالية والصندوق", "Finance & Cash"),
      items: [
        {
          key: "facturation",
          name: tr("Factures & Caisse", "الفوترة والصندوق", "Billing & Cash"),
          href: "/dashboard/facturation",
          icon: Receipt,
          color: "text-teal-500",
          bg: "bg-teal-50 dark:bg-teal-500/10",
          exact: true,
        },
        {
          key: "facturation",
          name: tr("Vouchers & Contrats", "فوشر وعقود وشهادات", "Vouchers & Contracts"),
          href: "/dashboard/facturation/documents",
          icon: FileCheck,
          color: "text-sky-500",
          bg: "bg-sky-50 dark:bg-sky-500/10",
        },
        {
          key: "dettes",
          name: tr("Dettes & Avances", "الديون والأقساط", "Debts & Advances"),
          href: "/dashboard/dettes",
          icon: CreditCard,
          color: "text-amber-500",
          bg: "bg-amber-50 dark:bg-amber-500/10",
        },
        {
          key: "finances",
          name: t("finances"),
          href: "/dashboard/finances",
          icon: Wallet,
          color: "text-rose-500",
          bg: "bg-rose-50 dark:bg-rose-500/10",
          exact: true,
        },
        {
          key: "finances",
          name: tr("Rentabilité Devises", "حاسبة الربحية والعملات", "Profitability FX"),
          href: "/dashboard/finances/rentabilite",
          icon: Calculator,
          color: "text-amber-600",
          bg: "bg-amber-50 dark:bg-amber-500/10",
        },
      ],
    },
    {
      id: "growth",
      title: tr("Réseau & IA", "الشبكة والذكاء", "Network & AI"),
      items: [
        {
          key: "marketplace",
          name: tr("B2B Marketplace", "سوق الوكالات B2B", "B2B Marketplace"),
          href: "/dashboard/marketplace",
          icon: Handshake,
          color: "text-amber-500",
          bg: "bg-amber-50 dark:bg-amber-500/10",
        },
        {
          key: "ai",
          name: t("safarAI"),
          href: "/dashboard/ai",
          icon: Sparkles,
          color: "text-indigo-600 dark:text-indigo-400",
          bg: "bg-indigo-50 dark:bg-indigo-500/10",
          exact: true,
        },
        {
          key: "ai",
          name: tr("Studio Promo IA", "ستوديو الإعلانات IA", "Promo Studio AI"),
          href: "/dashboard/ai/studio",
          icon: Megaphone,
          color: "text-orange-500",
          bg: "bg-orange-50 dark:bg-orange-500/10",
        },
      ],
    },
    {
      id: "admin",
      title: tr("Administration", "الإدارة والإعدادات", "Administration"),
      items: [
        ...(isAdmin
          ? [
              {
                key: "equipe",
                name: tr("Équipe & Activité", "الفريق والنشاط", "Team & Activity"),
                href: "/dashboard/equipe",
                icon: ShieldCheck,
                color: "text-amber-400",
                bg: "bg-amber-50 dark:bg-amber-500/10",
              },
            ]
          : []),
        {
          key: "parametres",
          name: t("settings"),
          href: "/dashboard/parametres",
          icon: Settings,
          color: "text-slate-500 dark:text-slate-400",
          bg: "bg-slate-100 dark:bg-[#0a1628]",
        },
      ],
    },
  ];

  // Filtrage strict par permissions
  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (link) =>
          link.key === "equipe" ||
          hasModuleAccess(userRole, userPermissions, link.key)
      ),
    }))
    .filter((group) => group.items.length > 0);

  const flatVisibleLinks = visibleGroups.flatMap((g) => g.items);
  const isRouteAllowed = canAccessPathname(userRole, userPermissions, pathname);
  const firstAllowedLink = flatVisibleLinks[0]?.href || "/dashboard";

  const checkLinkActive = (link: NavItem) => {
    if (link.exact) return pathname === link.href;
    return pathname === link.href || pathname.startsWith(`${link.href}/`);
  };

  return (
    <>
      <div className="bg-promax-paradise dark:bg-[#020617] dark:bg-none transition-colors duration-500 absolute inset-0 -z-10"></div>

      <div
        dir={isAr ? "rtl" : "ltr"}
        className="flex h-[100dvh] print:h-auto w-full max-w-[100vw] overflow-hidden print:overflow-visible text-slate-800 dark:text-slate-100 selection:bg-cyan-100 dark:selection:bg-cyan-900/50 relative"
      >
        {/* SIDEBAR DESKTOP (lg: 1024px+ pour laisser toute la largeur sur mobile & tablette) */}
        <aside className="hidden lg:flex print:hidden flex-col lg:w-[17rem] xl:w-[18.5rem] flex-shrink-0 h-full py-4 xl:py-5 px-3 xl:px-4">
          <div className="glass-promax dark:bg-[#040b16]/95 dark:border-[#0a1628] flex-1 flex flex-col relative z-20 transition-colors duration-500 shadow-2xl overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-br from-amber-100/40 dark:from-amber-900/10 to-transparent rounded-t-[1.75rem] pointer-events-none"></div>

            {/* LOGO SAFAR BY INVENTRA TECH */}
            <div className="h-20 xl:h-24 flex items-center px-5 xl:px-7 relative z-10 flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 bg-white dark:bg-[#0a1628] rounded-2xl shadow-[0_8px_15px_rgba(245,158,11,0.18)] dark:shadow-none border border-amber-200/60 dark:border-amber-500/30 flex-shrink-0">
                  <Compass className="h-6 w-6 xl:h-7 xl:w-7 text-amber-500 animate-[spin_12s_linear_infinite]" />
                </div>
                <div className="flex flex-col leading-none min-w-0">
                  <span className="font-extrabold text-xl xl:text-2xl tracking-tighter text-slate-800 dark:text-white truncate">
                    SAFAR<span className="text-amber-500 font-light">.PRO</span>
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400 mt-1 truncate">
                    by Inventra Tech
                  </span>
                </div>
              </div>
            </div>

            {/* NAVIGATION GROUPÉE */}
            <nav className="flex-1 px-3 xl:px-4 pb-5 space-y-5 relative z-10 overflow-y-auto no-scrollbar">
              {visibleGroups.map((group) => (
                <div key={group.id} className="space-y-1.5">
                  <p className="px-3.5 text-[10px] xl:text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-amber-400/80">
                    {group.title}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((link) => {
                      const isActive = checkLinkActive(link);
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          className={`flex items-center gap-3 xl:gap-4 px-3 xl:px-4 py-3 text-sm xl:text-[15px] font-bold rounded-2xl transition-all duration-300 group border ${
                            isActive
                              ? "bg-white dark:bg-[#0a1628] text-slate-900 dark:text-white shadow-[0_8px_20px_rgba(0,0,0,0.04)] dark:shadow-none border-white dark:border-amber-500/40"
                              : "text-slate-500 dark:text-slate-400 border-transparent hover:border-white dark:hover:border-[#0a1628] hover:bg-white/50 dark:hover:bg-[#0a1628]/50 hover:text-slate-900 dark:hover:text-white"
                          }`}
                        >
                          <div
                            className={`p-2 xl:p-2.5 rounded-xl flex-shrink-0 ${
                              isActive
                                ? "bg-cyan-500 text-white shadow-md"
                                : link.bg
                            } group-hover:scale-110 transition-transform duration-300 shadow-sm`}
                          >
                            <link.icon
                              className={`h-4 w-4 xl:h-5 xl:w-5 ${
                                isActive ? "text-white" : link.color
                              }`}
                            />
                          </div>
                          <span className="truncate">{link.name}</span>
                          {link.href === "/dashboard/ai" && !isActive && (
                            <span
                              className={`flex h-2 w-2 rounded-full bg-indigo-500 animate-pulse flex-shrink-0 ${
                                isAr ? "mr-auto" : "ml-auto"
                              }`}
                            ></span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            {/* SITE VITRINE & SUPPORT INVENTRA TECH */}
            <div className="px-3 xl:px-4 pt-2 space-y-2 relative z-10 flex-shrink-0">
              <ShareStorefrontButton agencyId={(session?.user as any)?.agencyId} />
              <InventraSidebarBadge />
            </div>

            {/* USER BOX */}
            <div className="p-3.5 m-3 xl:m-4 mt-2.5 bg-white/60 dark:bg-cyan-950/20 rounded-2xl border border-white dark:border-cyan-900/30 shadow-sm relative z-10 flex-shrink-0">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20 flex-shrink-0">
                  {session?.user?.name?.charAt(0) || "U"}
                </div>
                <div className="flex flex-col overflow-hidden min-w-0">
                  <span className="text-sm font-extrabold text-slate-800 dark:text-white truncate">
                    {session?.user?.name}
                  </span>
                  <span className="text-[11px] font-bold text-cyan-600 dark:text-amber-400 uppercase tracking-wider truncate">
                    {isAdmin
                      ? tr("Gérant / Admin", "المدير العام", "CEO / Admin")
                      : tr("Employé", "موظف الوكالة", "Employee")}
                  </span>
                </div>
              </div>
              <form action={signOutAction}>
                <Button
                  variant="ghost"
                  type="submit"
                  className="w-full text-rose-500 dark:text-rose-400 hover:text-white hover:bg-rose-500 dark:hover:bg-rose-500 dark:hover:text-white rounded-xl transition-all font-bold h-10 shadow-sm bg-white dark:bg-[#040b16] border border-transparent dark:border-rose-900/30"
                >
                  <LogOut className={`h-4 w-4 ${isAr ? "ml-2" : "mr-2"}`} />{" "}
                  {t("logout")}
                </Button>
              </form>
            </div>
          </div>
        </aside>

        {/* CONTENU PRINCIPAL */}
        <main className="flex-1 flex flex-col h-full print:h-auto min-w-0 overflow-hidden print:overflow-visible relative">
          {/* HEADER MOBILE & TABLETTE (< 1024px) */}
          <header className="lg:hidden print:hidden flex h-16 sm:h-[72px] items-center justify-between px-4 sm:px-6 glass-promax dark:bg-[#040b16]/90 dark:border-[#0a1628] m-3 sm:m-4 mb-0 flex-shrink-0 relative z-40">
            <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 bg-white dark:bg-[#0a1628] rounded-xl border border-amber-200/60 dark:border-amber-500/30 flex-shrink-0">
                <Compass className="h-5 w-5 text-amber-500" />
              </div>
              <div className="flex flex-col leading-none min-w-0">
                <span className="font-extrabold text-base sm:text-lg text-slate-800 dark:text-white truncate">
                  SAFAR<span className="text-amber-500 font-light">.PRO</span>
                </span>
                <span className="text-[9px] font-black uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400 mt-0.5 truncate">
                  by Inventra Tech
                </span>
              </div>
            </Link>

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger
                aria-label={t("menu")}
                className="p-2.5 bg-white dark:bg-[#0a1628] border border-slate-200/80 dark:border-[#172542] text-slate-800 dark:text-white rounded-xl shadow-sm active:scale-95 transition-transform"
              >
                <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
              </SheetTrigger>
              <SheetContent
                side={isAr ? "right" : "left"}
                className="w-[88vw] max-w-[340px] bg-white/95 dark:bg-[#040b16] backdrop-blur-3xl border-none p-0 text-slate-800 dark:text-white m-2 h-[calc(100dvh-16px)] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
              >
                <div className="p-6 pb-4 border-b border-slate-100 dark:border-slate-800/80 flex-shrink-0">
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-white block">
                    SAFAR<span className="text-amber-500 font-light">.PRO</span>
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-600 dark:text-amber-400">
                    by Inventra Tech
                  </span>
                </div>

                <nav className="flex-1 px-4 py-4 space-y-5 overflow-y-auto no-scrollbar">
                  {visibleGroups.map((group) => (
                    <div key={group.id} className="space-y-1.5">
                      <p className="px-3 text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-amber-400/80">
                        {group.title}
                      </p>
                      <div className="space-y-1.5">
                        {group.items.map((link) => {
                          const isActive = checkLinkActive(link);
                          return (
                            <Link
                              key={link.href}
                              href={link.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className={`flex items-center gap-3.5 p-3.5 rounded-2xl font-bold text-sm transition-all ${
                                isActive
                                  ? "bg-cyan-50 dark:bg-cyan-900/20 text-cyan-700 dark:text-cyan-400 shadow-sm border border-cyan-100 dark:border-cyan-800/30"
                                  : "text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-[#0a1628] border border-transparent dark:hover:border-[#172542]"
                              }`}
                            >
                              <div
                                className={`p-2 rounded-xl flex-shrink-0 ${
                                  isActive ? "bg-cyan-500 text-white" : link.bg
                                }`}
                              >
                                <link.icon
                                  className={`h-4 w-4 ${
                                    isActive ? "text-white" : link.color
                                  }`}
                                />
                              </div>
                              <span className="truncate">{link.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <div className="pt-2 space-y-2">
                    <ShareStorefrontButton
                      agencyId={(session?.user as any)?.agencyId}
                    />
                    <InventraSidebarBadge />
                  </div>
                </nav>

                {/* PROFIL & DÉCONNEXION DANS LE MENU MOBILE/TABLETTE */}
                <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#071123] flex-shrink-0 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-black flex-shrink-0">
                      {session?.user?.name?.charAt(0) || "U"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-800 dark:text-white truncate">
                        {session?.user?.name}
                      </p>
                      <p className="text-[11px] font-bold text-cyan-600 dark:text-amber-400 uppercase truncate">
                        {isAdmin
                          ? tr("Gérant / Admin", "المدير العام", "CEO / Admin")
                          : tr("Employé", "موظف الوكالة", "Employee")}
                      </p>
                    </div>
                  </div>
                  <form action={signOutAction}>
                    <Button
                      variant="ghost"
                      type="submit"
                      className="w-full text-rose-500 dark:text-rose-400 hover:text-white hover:bg-rose-500 rounded-xl font-bold h-10 bg-white dark:bg-[#040b16] border border-slate-200 dark:border-rose-900/30"
                    >
                      <LogOut className={`h-4 w-4 ${isAr ? "ml-2" : "mr-2"}`} />{" "}
                      {t("logout")}
                    </Button>
                  </form>
                </div>
              </SheetContent>
            </Sheet>
          </header>

          <div className="flex-1 overflow-y-auto overflow-x-hidden print:overflow-visible p-3 sm:p-5 lg:p-6 xl:p-8 print:p-0 w-full">
            <div className="max-w-[1600px] mx-auto w-full min-h-full">
              {isRouteAllowed ? (
                children
              ) : (
                <div className="min-h-[60vh] flex items-center justify-center p-4">
                  <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-rose-500/30 rounded-[2rem] p-6 sm:p-8 text-center space-y-4 shadow-2xl">
                    <div className="w-16 h-16 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto">
                      <Lock className="w-8 h-8" />
                    </div>
                    <h2 className="text-xl font-black text-slate-900 dark:text-white">
                      {tr(
                        "Accès restreint à cette section",
                        "ليس لديك صلاحية الدخول لهذه الصفحة",
                        "Restricted Access"
                      )}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                      {tr(
                        "Votre administrateur ne vous a pas accordé l'accès à ce module.",
                        "لم يمنحك المدير صلاحية الوصول إلى هذا القسم.",
                        "Your administrator has not granted you access to this module."
                      )}
                    </p>
                    {firstAllowedLink !== pathname && (
                      <Link
                        href={firstAllowedLink}
                        className="inline-block px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
                      >
                        {tr(
                          "Aller à mon espace autorisé",
                          "العودة إلى مساحتي",
                          "Go to my allowed workspace"
                        )}
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
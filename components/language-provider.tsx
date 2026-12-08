"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { dictionaries } from "@/lib/i18n/dictionaries";

export type Lang = "fr" | "ar" | "en";

const EXTRA_TRANSLATIONS: Record<Lang, Record<string, string>> = {
  fr: {
    crm: "CRM & Rappels",
    omra: "Omra & Hajj",
    outils: "Plan Bus & WhatsApp",
    marketplace: "B2B Marketplace",
    facturation: "Factures & Caisse",
    dettes: "Dettes & Avances",
    equipe: "Équipe & Accès",
    studioPromo: "Studio Promo",
    journal: "Journal d'activité",
    myStorefront: "Mon Site Vitrine",
    copyStorefrontLink: "Copier le lien de ma vitrine",
    openStorefront: "Ouvrir mon Site Vitrine public",
    add: "Ajouter",
    create: "Créer",
    save: "Enregistrer",
    cancel: "Annuler",
    confirm: "Confirmer",
    close: "Fermer",
    print: "Imprimer",
    export: "Exporter",
    search: "Rechercher...",
    filter: "Filtrer",
    all: "Tous",
    actions: "Actions",
    date: "Date",
    amount: "Montant",
    email: "Email / Identifiant",
    name: "Nom",
    notes: "Notes",
    loading: "Chargement...",
    teamTitle: "Gestion de l'Équipe & Permissions",
    teamSubtitle: "Créez des comptes employés, contrôlez leurs accès par module et suivez leur présence en ligne.",
    newEmployee: "Nouvel Employé",
    online: "En ligne",
    offline: "Hors ligne",
    lastActivity: "Dernière activité",
    lastLogin: "Dernière connexion",
    resetPassword: "Réinitialiser mot de passe",
    newPassword: "Nouveau mot de passe",
    permissionsLabel: "Modules autorisés",
    selectAll: "Tout sélectionner",
    unselectAll: "Tout désélectionner",
    accountActive: "Compte actif",
    accountDisabled: "Compte désactivé",
    accessDeniedTitle: "Accès non autorisé",
    accessDeniedDesc: "Votre compte employé n'a pas la permission d'accéder à cette section.",
    loginTitle: "Connexion à votre espace agence",
    loginIdentifier: "Identifiant ou Email",
    loginPassword: "Mot de passe",
    loginSubmit: "Se connecter",
    loginErrorInvalid: "Identifiant ou mot de passe incorrect.",
    loginErrorDisabled: "Ce compte employé a été désactivé par l'administrateur.",
    loginErrorExpired: "Votre abonnement a expiré ou est suspendu. Veuillez contacter le responsable au 0676346622.",
    subWarn7: "Votre abonnement expire dans {days} jour(s). Pour éviter toute interruption de service, veuillez contacter le responsable au 0676346622.",
    subWarnUrgent: "URGENT : Votre abonnement expire dans {days} jour(s) ! Veuillez contacter le responsable au 0676346622.",
  },
  ar: {
    crm: "إدارة العملاء والتذكير",
    omra: "العمرة والحج",
    outils: "مخطط الحافلة وواتساب",
    marketplace: "سوق الوكالات B2B",
    facturation: "الفواتير والصندوق",
    dettes: "الديون والأقساط",
    equipe: "الموظفون والصلاحيات",
    studioPromo: "ستوديو الإعلانات",
    journal: "سجل النشاطات",
    myStorefront: "موقعي الإلكتروني",
    copyStorefrontLink: "نسخ رابط الموقع",
    openStorefront: "فتح موقع الوكالة العام",
    add: "إضافة",
    create: "إنشاء",
    save: "حفظ",
    cancel: "إلغاء",
    confirm: "تأكيد",
    close: "إغلاق",
    print: "طباعة",
    export: "تصدير",
    search: "بحث...",
    filter: "تصفية",
    all: "الكل",
    actions: "الإجراءات",
    date: "التاريخ",
    amount: "المبلغ",
    email: "البريد / اسم المستخدم",
    name: "الاسم",
    notes: "ملاحظات",
    loading: "جاري التحميل...",
    teamTitle: "إدارة الموظفين والصلاحيات",
    teamSubtitle: "أنشئ حسابات للموظفين، وحدد صلاحيات كل قسم بدقة، وتابع المتصلين حالياً.",
    newEmployee: "إضافة موظف جديد",
    online: "متصل الآن",
    offline: "غير متصل",
    lastActivity: "آخر نشاط",
    lastLogin: "آخر تسجيل دخول",
    resetPassword: "إعادة تعيين كلمة المرور",
    newPassword: "كلمة المرور الجديدة",
    permissionsLabel: "الأقسام المسموح بها",
    selectAll: "تحديد الكل",
    unselectAll: "إلغاء تحديد الكل",
    accountActive: "حساب نشط",
    accountDisabled: "حساب معطل",
    accessDeniedTitle: "غير مصرح بالدخول",
    accessDeniedDesc: "ليس لديك صلاحية للوصول إلى هذا القسم. يرجى مراجعة مدير الوكالة.",
    loginTitle: "تسجيل الدخول إلى مساحة الوكالة",
    loginIdentifier: "اسم المستخدم أو البريد الإلكتروني",
    loginPassword: "كلمة المرور",
    loginSubmit: "تسجيل الدخول",
    loginErrorInvalid: "اسم المستخدم أو كلمة المرور غير صحيحة.",
    loginErrorDisabled: "تم تعطيل هذا الحساب من طرف المدير.",
    loginErrorExpired: "انتهت صلاحية اشتراكك أو تم إيقافه. يرجى الاتصال بالمسؤول على الرقم 0676346622.",
    subWarn7: "سينتهي اشتراكك خلال {days} أيام. لتجنب انقطاع الخدمة، يرجى الاتصال بالمسؤول على الرقم 0676346622.",
    subWarnUrgent: "عاجل: سينتهي اشتراكك خلال {days} يوم/أيام! يرجى الاتصال بالمسؤول على الرقم 0676346622.",
  },
  en: {
    crm: "CRM & Reminders",
    omra: "Umrah & Hajj",
    outils: "Bus Plan & WhatsApp",
    marketplace: "B2B Marketplace",
    facturation: "Invoices & Cash",
    dettes: "Debts & Advances",
    equipe: "Team & Access",
    studioPromo: "Promo Studio",
    journal: "Activity Log",
    myStorefront: "My Storefront",
    copyStorefrontLink: "Copy storefront link",
    openStorefront: "Open public agency storefront",
    add: "Add",
    create: "Create",
    save: "Save",
    cancel: "Cancel",
    confirm: "Confirm",
    close: "Close",
    print: "Print",
    export: "Export",
    search: "Search...",
    filter: "Filter",
    all: "All",
    actions: "Actions",
    date: "Date",
    amount: "Amount",
    email: "Username / Email",
    name: "Name",
    notes: "Notes",
    loading: "Loading...",
    teamTitle: "Team & Permissions Management",
    teamSubtitle: "Create employee accounts, control per-module access, and monitor online status.",
    newEmployee: "New Employee",
    online: "Online",
    offline: "Offline",
    lastActivity: "Last activity",
    lastLogin: "Last login",
    resetPassword: "Reset password",
    newPassword: "New password",
    permissionsLabel: "Allowed modules",
    selectAll: "Select all",
    unselectAll: "Unselect all",
    accountActive: "Active account",
    accountDisabled: "Disabled account",
    accessDeniedTitle: "Access Denied",
    accessDeniedDesc: "Your employee account does not have permission to access this module.",
    loginTitle: "Sign in to your agency workspace",
    loginIdentifier: "Username or Email",
    loginPassword: "Password",
    loginSubmit: "Sign in",
    loginErrorInvalid: "Invalid username or password.",
    loginErrorDisabled: "This employee account has been disabled by the administrator.",
    loginErrorExpired: "Your subscription has expired or is suspended. Please contact the administrator at 0676346622.",
    subWarn7: "Your subscription expires in {days} day(s). To avoid service interruption, please contact the administrator at 0676346622.",
    subWarnUrgent: "URGENT: Your subscription expires in {days} day(s)! Please contact the administrator at 0676346622.",
  },
};

const MERGED_TRANSLATIONS: Record<Lang, Record<string, string>> = {
  fr: { ...EXTRA_TRANSLATIONS.fr, ...dictionaries.fr },
  ar: { ...EXTRA_TRANSLATIONS.ar, ...dictionaries.ar },
  en: { ...EXTRA_TRANSLATIONS.en, ...dictionaries.en },
};

type LanguageContextType = {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  tr: (fr: string, ar: string, en: string) => string;
};

const LanguageContext = createContext<LanguageContextType>({
  lang: "fr",
  dir: "ltr",
  setLang: () => {},
  t: (k) => k,
  tr: (fr) => fr,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");

  useEffect(() => {
    const saved = (localStorage.getItem("safar_lang") ||
      localStorage.getItem("lang")) as Lang | null;
    if (saved && (saved === "fr" || saved === "ar" || saved === "en")) {
      setLangState(saved);
      document.documentElement.lang = saved;
      document.documentElement.dir = saved === "ar" ? "rtl" : "ltr";
    }
  }, []);

  const setLang = (newLang: Lang) => {
    setLangState(newLang);
    localStorage.setItem("safar_lang", newLang);
    localStorage.setItem("lang", newLang);
    if (typeof document !== "undefined") {
      document.documentElement.lang = newLang;
      document.documentElement.dir = newLang === "ar" ? "rtl" : "ltr";
    }
  };

  const t = (key: string, vars?: Record<string, string | number>) => {
    let text =
      MERGED_TRANSLATIONS[lang]?.[key] || MERGED_TRANSLATIONS.fr[key] || key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  };

  const tr = (fr: string, ar: string, en: string) => {
    if (lang === "ar") return ar;
    if (lang === "en") return en;
    return fr;
  };

  return (
    <LanguageContext.Provider
      value={{ lang, dir: lang === "ar" ? "rtl" : "ltr", setLang, t, tr }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
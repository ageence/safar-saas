"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type Lang = "fr" | "ar" | "en";

const TRANSLATIONS: Record<Lang, Record<string, string>> = {
  fr: {
    // Navigation & Modules
    dashboard: "Tableau de bord",
    clients: "Clients",
    crm: "CRM & Rappels",
    voyages: "Voyages & Offres",
    omra: "Omra & Hajj",
    outils: "Plan Bus & WhatsApp",
    marketplace: "B2B Marketplace",
    visas: "Visas",
    safarAI: "Safar AI",
    finances: "Finances",
    facturation: "Factures & Caisse",
    dettes: "Dettes & Avances",
    equipe: "Équipe & Accès",
    settings: "Paramètres",
    logout: "Déconnexion",
    menu: "Menu",

    // Actions communes & Tableaux
    add: "Ajouter",
    create: "Créer",
    edit: "Modifier",
    save: "Enregistrer",
    cancel: "Annuler",
    delete: "Supprimer",
    confirm: "Confirmer",
    close: "Fermer",
    print: "Imprimer",
    export: "Exporter",
    search: "Rechercher...",
    filter: "Filtrer",
    all: "Tous",
    actions: "Actions",
    status: "Statut",
    date: "Date",
    amount: "Montant",
    total: "Total",
    paid: "Payé",
    remaining: "Reste à payer",
    phone: "Téléphone",
    email: "Email / Identifiant",
    name: "Nom",
    notes: "Notes",
    loading: "Chargement...",
    noData: "Aucune donnée disponible.",

    // Équipe & Permissions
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

    // Login & Erreurs
    loginTitle: "Connexion à votre espace agence",
    loginIdentifier: "Identifiant ou Email",
    loginPassword: "Mot de passe",
    loginSubmit: "Se connecter",
    loginErrorInvalid: "Identifiant ou mot de passe incorrect.",
    loginErrorDisabled: "Ce compte employé a été désactivé par l'administrateur.",
    loginErrorExpired: "Votre abonnement a expiré ou est suspendu. Veuillez contacter le responsable au 0676346622.",

    // Bannière expiration abonnement
    subWarn7: "Votre abonnement expire dans {days} jour(s). Pour éviter toute interruption de service, veuillez contacter le responsable au 0676346622.",
    subWarnUrgent: "URGENT : Votre abonnement expire dans {days} jour(s) ! Veuillez contacter le responsable au 0676346622.",
  },
  ar: {
    // Navigation & Modules
    dashboard: "لوحة التحكم",
    clients: "الزبائن",
    crm: "إدارة العملاء والتذكير",
    voyages: "الرحلات والعروض",
    omra: "العمرة والحج",
    outils: "مخطط الحافلة وواتساب",
    marketplace: "سوق الوكالات B2B",
    visas: "التأشيرات",
    safarAI: "مساعد سفر الذكي",
    finances: "المالية",
    facturation: "الفواتير والصندوق",
    dettes: "الديون والأقساط",
    equipe: "الموظفون والصلاحيات",
    settings: "الإعدادات",
    logout: "تسجيل الخروج",
    menu: "القائمة",

    // Actions communes & Tableaux
    add: "إضافة",
    create: "إنشاء",
    edit: "تعديل",
    save: "حفظ",
    cancel: "إلغاء",
    delete: "حذف",
    confirm: "تأكيد",
    close: "إغلاق",
    print: "طباعة",
    export: "تصدير",
    search: "بحث...",
    filter: "تصفية",
    all: "الكل",
    actions: "الإجراءات",
    status: "الحالة",
    date: "التاريخ",
    amount: "المبلغ",
    total: "المجموع",
    paid: "المدفوع",
    remaining: "المتبقي",
    phone: "رقم الهاتف",
    email: "البريد / اسم المستخدم",
    name: "الاسم",
    notes: "ملاحظات",
    loading: "جاري التحميل...",
    noData: "لا توجد بيانات متاحة.",

    // Équipe & Permissions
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

    // Login & Erreurs
    loginTitle: "تسجيل الدخول إلى مساحة الوكالة",
    loginIdentifier: "اسم المستخدم أو البريد الإلكتروني",
    loginPassword: "كلمة المرور",
    loginSubmit: "تسجيل الدخول",
    loginErrorInvalid: "اسم المستخدم أو كلمة المرور غير صحيحة.",
    loginErrorDisabled: "تم تعطيل هذا الحساب من طرف المدير.",
    loginErrorExpired: "انتهت صلاحية اشتراكك أو تم إيقافه. يرجى الاتصال بالمسؤول على الرقم 0676346622.",

    // Bannière expiration abonnement
    subWarn7: "سينتهي اشتراكك خلال {days} أيام. لتجنب انقطاع الخدمة، يرجى الاتصال بالمسؤول على الرقم 0676346622.",
    subWarnUrgent: "عاجل: سينتهي اشتراكك خلال {days} يوم/أيام! يرجى الاتصال بالمسؤول على الرقم 0676346622.",
  },
  en: {
    // Navigation & Modules
    dashboard: "Dashboard",
    clients: "Clients",
    crm: "CRM & Reminders",
    voyages: "Trips & Offers",
    omra: "Umrah & Hajj",
    outils: "Bus Plan & WhatsApp",
    marketplace: "B2B Marketplace",
    visas: "Visas",
    safarAI: "Safar AI",
    finances: "Finances",
    facturation: "Invoices & Cash",
    dettes: "Debts & Advances",
    equipe: "Team & Access",
    settings: "Settings",
    logout: "Sign out",
    menu: "Menu",

    // Actions communes & Tableaux
    add: "Add",
    create: "Create",
    edit: "Edit",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    confirm: "Confirm",
    close: "Close",
    print: "Print",
    export: "Export",
    search: "Search...",
    filter: "Filter",
    all: "All",
    actions: "Actions",
    status: "Status",
    date: "Date",
    amount: "Amount",
    total: "Total",
    paid: "Paid",
    remaining: "Balance due",
    phone: "Phone",
    email: "Username / Email",
    name: "Name",
    notes: "Notes",
    loading: "Loading...",
    noData: "No data available.",

    // Équipe & Permissions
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

    // Login & Erreurs
    loginTitle: "Sign in to your agency workspace",
    loginIdentifier: "Username or Email",
    loginPassword: "Password",
    loginSubmit: "Sign in",
    loginErrorInvalid: "Invalid username or password.",
    loginErrorDisabled: "This employee account has been disabled by the administrator.",
    loginErrorExpired: "Your subscription has expired or is suspended. Please contact the administrator at 0676346622.",

    // Bannière expiration abonnement
    subWarn7: "Your subscription expires in {days} day(s). To avoid service interruption, please contact the administrator at 0676346622.",
    subWarnUrgent: "URGENT: Your subscription expires in {days} day(s)! Please contact the administrator at 0676346622.",
  },
};

type LanguageContextType = {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<LanguageContextType>({
  lang: "fr",
  dir: "ltr",
  setLang: () => {},
  t: (k) => k,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");

  useEffect(() => {
    const saved = localStorage.getItem("safar_lang") as Lang | null;
    if (saved && (saved === "fr" || saved === "ar" || saved === "en")) {
      setLangState(saved);
      document.documentElement.lang = saved;
      document.documentElement.dir = saved === "ar" ? "rtl" : "ltr";
    }
  }, []);

  const setLang = (newLang: Lang) => {
    setLangState(newLang);
    localStorage.setItem("safar_lang", newLang);
    if (typeof document !== "undefined") {
      document.documentElement.lang = newLang;
      document.documentElement.dir = newLang === "ar" ? "rtl" : "ltr";
    }
  };

  const t = (key: string, vars?: Record<string, string | number>) => {
    let text = TRANSLATIONS[lang]?.[key] || TRANSLATIONS.fr[key] || key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  };

  return (
    <LanguageContext.Provider value={{ lang, dir: lang === "ar" ? "rtl" : "ltr", setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
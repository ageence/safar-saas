export interface SubPermission {
  key: string;
  labelFr: string;
  labelAr: string;
  labelEn: string;
}

export interface AppModule {
  key: string;
  href: string;
  matchPaths: string[];
  labelFr: string;
  labelAr: string;
  labelEn: string;
  subPermissions: SubPermission[];
}

export const APP_MODULES: AppModule[] = [
  {
    key: "dashboard",
    href: "/dashboard",
    matchPaths: ["/dashboard"],
    labelFr: "Tableau de bord",
    labelAr: "لوحة التحكم",
    labelEn: "Dashboard",
    subPermissions: [
      { key: "dashboard:view", labelFr: "Voir la vue d'ensemble", labelAr: "عرض النظرة العامة", labelEn: "View overview" },
      { key: "dashboard:kpis", labelFr: "Voir les KPIs & chiffres clés", labelAr: "عرض الإحصائيات والأرقام", labelEn: "View KPIs & metrics" },
      { key: "dashboard:alerts", labelFr: "Voir les alertes & notifications", labelAr: "عرض التنبيهات والإشعارات", labelEn: "View alerts & notifications" },
    ],
  },
  {
    key: "clients",
    href: "/dashboard/clients",
    matchPaths: ["/dashboard/clients", "/dashboard/bookings"],
    labelFr: "Clients & Réservations",
    labelAr: "الزبائن والحجوزات",
    labelEn: "Clients & Bookings",
    subPermissions: [
      { key: "clients:view", labelFr: "Voir la liste & fiches clients", labelAr: "عرض قائمة وملفات الزبائن", labelEn: "View clients & files" },
      { key: "clients:create", labelFr: "Ajouter un client / réservation", labelAr: "إضافة زبون / حجز", labelEn: "Create client / booking" },
      { key: "clients:edit", labelFr: "Modifier un client / statut", labelAr: "تعديل زبون / حالة الحجز", labelEn: "Edit client / status" },
      { key: "clients:delete", labelFr: "Supprimer un client / réservation", labelAr: "حذف زبون / حجز", labelEn: "Delete client / booking" },
      { key: "clients:scan", labelFr: "Scanner passeport (OCR)", labelAr: "مسح جواز السفر (OCR)", labelEn: "Passport OCR scan" },
      { key: "clients:payments", labelFr: "Encaisser paiements client", labelAr: "تحصيل مدفوعات الزبون", labelEn: "Collect client payments" },
    ],
  },
  {
    key: "crm",
    href: "/dashboard/crm",
    matchPaths: ["/dashboard/crm"],
    labelFr: "CRM & Rappels",
    labelAr: "إدارة العملاء CRM والتذكيرات",
    labelEn: "CRM & Reminders",
    subPermissions: [
      { key: "crm:view", labelFr: "Voir appels, notes & rappels", labelAr: "عرض المكالمات والملاحظات والتذكيرات", labelEn: "View calls, notes & reminders" },
      { key: "crm:notes", labelFr: "Ajouter appels / notes / WhatsApp", labelAr: "إضافة مكالمات وملاحظات", labelEn: "Add calls / notes" },
      { key: "crm:reminders", labelFr: "Créer & valider des rappels", labelAr: "إنشاء وإتمام التذكيرات", labelEn: "Create & complete reminders" },
    ],
  },
  {
    key: "offres",
    href: "/dashboard/offres",
    matchPaths: ["/dashboard/offres"],
    labelFr: "Voyages & Catalogue Offres",
    labelAr: "الرحلات وعروض السفر",
    labelEn: "Trips & Offers",
    subPermissions: [
      { key: "offres:view", labelFr: "Voir le catalogue voyages", labelAr: "عرض كتالوج الرحلات", labelEn: "View trips catalog" },
      { key: "offres:create", labelFr: "Créer un voyage / offre", labelAr: "إنشاء رحلة / عرض", labelEn: "Create trip / offer" },
      { key: "offres:edit", labelFr: "Modifier un voyage / offre", labelAr: "تعديل رحلة / عرض", labelEn: "Edit trip / offer" },
      { key: "offres:delete", labelFr: "Supprimer un voyage / offre", labelAr: "حذف رحلة / عرض", labelEn: "Delete trip / offer" },
      { key: "offres:public_link", labelFr: "Partager page publique", labelAr: "مشاركة الصفحة العامة", labelEn: "Share public page" },
    ],
  },
  {
    key: "omra",
    href: "/dashboard/omra",
    matchPaths: ["/dashboard/omra"],
    labelFr: "Omra & Hajj",
    labelAr: "العمرة والحج",
    labelEn: "Omra & Hajj",
    subPermissions: [
      { key: "omra:view", labelFr: "Voir les programmes Omra", labelAr: "عرض برامج العمرة", labelEn: "View Omra programs" },
      { key: "omra:create", labelFr: "Créer un programme Omra", labelAr: "إنشاء برنامج عمرة", labelEn: "Create Omra program" },
      { key: "omra:edit", labelFr: "Modifier un programme Omra", labelAr: "تعديل برنامج عمرة", labelEn: "Edit Omra program" },
      { key: "omra:delete", labelFr: "Supprimer un programme Omra", labelAr: "حذف برنامج عمرة", labelEn: "Delete Omra program" },
      { key: "omra:pilgrims", labelFr: "Gérer pèlerins & Mahrams", labelAr: "إدارة المعتمرين والمحارم", labelEn: "Manage pilgrims & Mahrams" },
      { key: "omra:rooms_buses", labelFr: "Gérer chambres, bus & guides", labelAr: "إدارة الغرف والحافلات والمرشدين", labelEn: "Manage rooms, buses & guides" },
      { key: "omra:payments", labelFr: "Encaisser paiements Omra", labelAr: "تحصيل مدفوعات العمرة", labelEn: "Collect Omra payments" },
    ],
  },
  {
    key: "outils",
    href: "/dashboard/outils",
    matchPaths: ["/dashboard/outils"],
    labelFr: "Plan Bus & WhatsApp",
    labelAr: "مخطط الحافلة وواتساب",
    labelEn: "Bus Plan & WhatsApp",
    subPermissions: [
      { key: "outils:view", labelFr: "Accéder aux outils", labelAr: "الدخول للأدوات", labelEn: "Access tools" },
      { key: "outils:bus_seats", labelFr: "Attribuer / modifier sièges bus", labelAr: "تخصيص مقاعد الحافلة", labelEn: "Assign bus seats" },
      { key: "outils:whatsapp", labelFr: "Envois & modèles WhatsApp", labelAr: "رسائل وقوالب واتساب", labelEn: "WhatsApp templates" },
    ],
  },
  {
    key: "marketplace",
    href: "/dashboard/marketplace",
    matchPaths: ["/dashboard/marketplace"],
    labelFr: "B2B Marketplace",
    labelAr: "سوق الوكالات B2B",
    labelEn: "B2B Marketplace",
    subPermissions: [
      { key: "marketplace:view", labelFr: "Consulter les offres B2B", labelAr: "تصفح عروض B2B", labelEn: "Browse B2B listings" },
      { key: "marketplace:publish", labelFr: "Publier des places B2B", labelAr: "نشر مقاعد B2B", labelEn: "Publish B2B seats" },
      { key: "marketplace:edit", labelFr: "Modifier / fermer ses offres", labelAr: "تعديل / إغلاق العروض", labelEn: "Edit / close listings" },
      { key: "marketplace:delete", labelFr: "Supprimer ses offres", labelAr: "حذف العروض", labelEn: "Delete listings" },
      { key: "marketplace:book", labelFr: "Demander des places partenaires", labelAr: "طلب حجز مقاعد", labelEn: "Request partner seats" },
      { key: "marketplace:approve", labelFr: "Accepter / refuser demandes", labelAr: "قبول / رفض الطلبات", labelEn: "Approve / reject requests" },
      { key: "marketplace:contracts", labelFr: "Contrats PDF & paiements B2B", labelAr: "عقود PDF ومدفوعات B2B", labelEn: "PDF contracts & payments" },
    ],
  },
  {
    key: "visas",
    href: "/dashboard/visas",
    matchPaths: ["/dashboard/visas", "/dashboard/liens-visa"],
    labelFr: "Visas & Campagnes",
    labelAr: "التأشيرات والحملات",
    labelEn: "Visas & Campaigns",
    subPermissions: [
      { key: "visas:view", labelFr: "Voir les dossiers Visa", labelAr: "عرض ملفات التأشيرات", labelEn: "View visa files" },
      { key: "visas:create", labelFr: "Créer une demande Visa", labelAr: "إضافة طلب تأشيرة", labelEn: "Create visa application" },
      { key: "visas:edit", labelFr: "Modifier statut, RDV & tarif", labelAr: "تعديل الحالة والموعد والسعر", labelEn: "Edit status, appointment & price" },
      { key: "visas:delete", labelFr: "Supprimer un dossier Visa", labelAr: "حذف ملف تأشيرة", labelEn: "Delete visa file" },
      { key: "visas:campagnes", labelFr: "Campagnes & liens Visa", labelAr: "حملات وروابط التأشيرة", labelEn: "Visa campaigns & links" },
    ],
  },
  {
    key: "ai",
    href: "/dashboard/ai",
    matchPaths: ["/dashboard/ai"],
    labelFr: "SafarAI Assistant",
    labelAr: "مساعد SafarAI",
    labelEn: "SafarAI Assistant",
    subPermissions: [
      { key: "ai:view", labelFr: "Utiliser l'assistant SafarAI", labelAr: "استخدام المساعد الذكي", labelEn: "Use SafarAI assistant" },
    ],
  },
  {
    key: "finances",
    href: "/dashboard/finances",
    matchPaths: ["/dashboard/finances"],
    labelFr: "Finances & Trésorerie",
    labelAr: "المالية والخزينة",
    labelEn: "Finances",
    subPermissions: [
      { key: "finances:view", labelFr: "Voir revenus, dépenses & bénéfices", labelAr: "عرض المداخيل والمصاريف والأرباح", labelEn: "View revenue & profits" },
      { key: "finances:expenses", labelFr: "Ajouter / gérer les dépenses", labelAr: "إضافة وإدارة المصاريف", labelEn: "Manage expenses" },
    ],
  },
  {
    key: "facturation",
    href: "/dashboard/facturation",
    matchPaths: ["/dashboard/facturation"],
    labelFr: "Factures, Devis & Caisse",
    labelAr: "الفوترة، عروض الأسعار والصندوق",
    labelEn: "Billing, Quotes & Cash",
    subPermissions: [
      { key: "facturation:view", labelFr: "Voir factures, devis & caisse", labelAr: "عرض الفواتير وعروض الأسعار والصندوق", labelEn: "View invoices, quotes & cash" },
      { key: "facturation:quotes", labelFr: "Créer & convertir des devis", labelAr: "إنشاء وتحويل عروض الأسعار", labelEn: "Create & convert quotes" },
      { key: "facturation:invoices", labelFr: "Créer factures / reçus & encaisser", labelAr: "إنشاء الفواتير والوصولات والتحصيل", labelEn: "Create invoices & collect" },
      { key: "facturation:print", labelFr: "Imprimer / Exporter PDF", labelAr: "طباعة وتصدير PDF", labelEn: "Print / Export PDF" },
      { key: "facturation:cash", labelFr: "Enregistrer sorties de caisse", labelAr: "تسجيل مصاريف الصندوق اليومي", labelEn: "Record daily cash outflows" },
    ],
  },
  {
    key: "dettes",
    href: "/dashboard/dettes",
    matchPaths: ["/dashboard/dettes"],
    labelFr: "Dettes & Avances",
    labelAr: "الديون والتسبيقات",
    labelEn: "Debts & Advances",
    subPermissions: [
      { key: "dettes:view", labelFr: "Voir dettes & paiements partiels", labelAr: "عرض الديون والدفعات الجزئية", labelEn: "View debts & partial payments" },
      { key: "dettes:create", labelFr: "Ajouter une dette / client endetté", labelAr: "إضافة دين جديد", labelEn: "Add debt record" },
      { key: "dettes:edit", labelFr: "Modifier une dette", labelAr: "تعديل دين", labelEn: "Edit debt" },
      { key: "dettes:delete", labelFr: "Supprimer une dette", labelAr: "حذف دين", labelEn: "Delete debt" },
      { key: "dettes:collect", labelFr: "Ajouter versements / encaisser", labelAr: "إضافة دفعة / تحصيل", labelEn: "Collect debt payments" },
    ],
  },
  {
    key: "parametres",
    href: "/dashboard/parametres",
    matchPaths: ["/dashboard/parametres"],
    labelFr: "Paramètres Agence",
    labelAr: "إعدادات الوكالة",
    labelEn: "Agency Settings",
    subPermissions: [
      { key: "parametres:view", labelFr: "Voir les paramètres", labelAr: "عرض الإعدادات", labelEn: "View settings" },
      { key: "parametres:edit", labelFr: "Modifier profil agence, langue & thème", labelAr: "تعديل معلومات الوكالة واللغة والمظهر", labelEn: "Edit agency profile & theme" },
    ],
  },
];

export const ALL_PERMISSION_KEYS: string[] = APP_MODULES.flatMap((m) => [
  m.key,
  ...m.subPermissions.map((s) => s.key),
]);

const PWD_PREFIX = "__pwd__:";

export function isAdminRole(role?: string | null): boolean {
  const r = String(role || "").toUpperCase();
  return r === "SUPER_ADMIN" || r === "AGENCY_ADMIN" || r === "ADMIN";
}

export function extractCleanPermissions(
  raw: string | string[] | null | undefined
): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter(
      (item): item is string =>
        typeof item === "string" && !item.startsWith(PWD_PREFIX)
    );
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is string =>
          typeof item === "string" && !item.startsWith(PWD_PREFIX)
      );
    }
  } catch {
    // ignore malformed json
  }
  return [];
}

export function extractEncryptedPassword(
  raw: string | null | undefined
): string {
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const entry = parsed.find(
        (item): item is string =>
          typeof item === "string" && item.startsWith(PWD_PREFIX)
      );
      return entry ? entry.slice(PWD_PREFIX.length) : "";
    }
  } catch {
    // ignore
  }
  return "";
}

export function packPermissionsWithPassword(
  permissions: string[],
  encryptedPassword?: string
): string {
  const clean = Array.from(
    new Set(
      permissions.filter(
        (p) => typeof p === "string" && p.trim() !== "" && !p.startsWith(PWD_PREFIX)
      )
    )
  );
  if (encryptedPassword) {
    clean.push(`${PWD_PREFIX}${encryptedPassword}`);
  }
  return JSON.stringify(clean);
}

export function hasModuleAccess(
  role: string | null | undefined,
  permissions: string[],
  moduleKey: string
): boolean {
  if (isAdminRole(role) || permissions.includes("*")) return true;
  if (permissions.includes(moduleKey)) return true;
  return permissions.some((p) => p.startsWith(`${moduleKey}:`));
}

export function hasPermission(
  role: string | null | undefined,
  permissions: string[],
  permKey: string
): boolean {
  if (isAdminRole(role) || permissions.includes("*")) return true;
  if (permissions.includes(permKey)) return true;
  // Rétrocompatibilité : si l'ancien compte avait uniquement la clé du module sans sous-clés
  if (permKey.includes(":")) {
    const modKey = permKey.split(":")[0];
    const hasExplicitSubs = permissions.some((p) => p.startsWith(`${modKey}:`));
    if (!hasExplicitSubs && permissions.includes(modKey)) return true;
  }
  return false;
}

export function canAccessPathname(
  role: string | null | undefined,
  permissions: string[],
  pathname: string
): boolean {
  if (isAdminRole(role) || permissions.includes("*")) return true;
  if (pathname.startsWith("/dashboard/equipe")) return false;
  if (pathname === "/dashboard") {
    return hasModuleAccess(role, permissions, "dashboard");
  }
  const matched = APP_MODULES.find(
    (m) =>
      m.key !== "dashboard" &&
      m.matchPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  );
  if (!matched) return true;
  return hasModuleAccess(role, permissions, matched.key);
}
export const INVENTRA_BRAND = {
  productName: "Safar",
  fullName: "Safar by Inventra Tech",
  companyName: "Inventra Tech",
  developedBy: "Développé par Inventra Tech",
  version: "v2.0",
  phoneDisplay: "+213 676 34 66 22",
  phoneHref: "tel:+213676346622",
  whatsappNumber: "213676346622",
  email: "inventratech@outlook.fr",
  emailHref: "mailto:inventratech@outlook.fr",
  facebookLabel: "Inventra Tech",
  facebookUrl: "https://www.facebook.com/profile.php?id=61597567439058",
  instagramLabel: "inventra_tech",
  instagramUrl: "https://www.instagram.com/inventra_tech/",
  tiktokLabel: "inventra_tech",
  tiktokUrl: "https://www.tiktok.com/@inventra_tech",
  copyright: "© 2026 Inventra Tech. Tous Droits Réservés.",
} as const;

export function getInventraWhatsAppUrl(customMessage?: string) {
  const text =
    customMessage ||
    "Bonjour Inventra Tech, je vous contacte au sujet de la plateforme Safar.";
  return `https://wa.me/${INVENTRA_BRAND.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import {
  MapPin,
  Phone,
  CheckCircle2,
  User,
  Send,
  Building2,
  Globe,
  ArrowLeft,
  UploadCloud,
  FileImage,
  FileText,
} from "lucide-react";
import { submitVisaApplication } from "./actions";
import { formatAgencyAddress } from "@/lib/agency-address";
import { InventraFooter } from "@/components/inventra-brand";
import { PhoneInput } from "@/components/phone-input";
import { CountrySelect } from "@/components/country-select";

const dict = {
  fr: {
    backStore: "Retour à la vitrine",
    agencyFallback: "Agence de Voyage",
    apply: "Demande de Visa",
    subtitle: "Remplissez le formulaire ci-dessous pour lancer votre procédure.",
    personalInfo: "Informations Personnelles",
    tripInfo: "Détails du Visa souhaité",
    docsTitle: "Pièces jointes (Photo d'identité & Passeport)",
    docsSubtitle: "Optionnel mais recommandé pour un traitement plus rapide.",
    uploadPhoto: "Photo d'identité",
    uploadPass: "Copie du Passeport",
    dragDrop: "Cliquez ou glissez un fichier",
    sizeRule: "JPG, PNG ou PDF",
    remove: "Retirer",
    fileTooBig: "Le fichier dépasse 10 Mo.",
    pdfTooBig:
      "Le fichier PDF dépasse 3,5 Mo. Veuillez le compresser ou envoyer une photo.",
    firstName: "Prénom",
    lastName: "Nom",
    phone: "Numéro de téléphone",
    phoneMissing: "Veuillez saisir votre numéro de téléphone.",
    countryMissing: "Veuillez sélectionner le pays de destination.",
    passport: "Numéro de Passeport",
    country: "Pays de destination",
    visaType: "Type de Visa",
    types: [
      "Touristique",
      "Affaires",
      "Études",
      "Regroupement Familial",
      "Médical",
    ],
    notes: "Remarques (Optionnel)",
    notesPlaceholder: "Dates souhaitées, nombre de personnes...",
    submit: "Envoyer ma demande",
    loading: "Envoi en cours...",
    successMsg: "Votre demande a été envoyée avec succès !",
    refLabel: "Référence de suivi :",
    contactSoon:
      "vous contactera très prochainement sur votre numéro de téléphone.",
    errorGeneric: "Une erreur est survenue. Veuillez réessayer.",
    errorNetwork: "Erreur de connexion. Veuillez réessayer.",
  },
  en: {
    backStore: "Back to storefront",
    agencyFallback: "Travel Agency",
    apply: "Visa Application",
    subtitle: "Fill out the form below to start your procedure.",
    personalInfo: "Personal Information",
    tripInfo: "Requested Visa Details",
    docsTitle: "Documents (Passport Photo & Passport Copy)",
    docsSubtitle: "Optional, recommended for faster processing.",
    uploadPhoto: "Passport Photo",
    uploadPass: "Passport Copy",
    dragDrop: "Click or drop a file",
    sizeRule: "JPG, PNG or PDF",
    remove: "Remove",
    fileTooBig: "File exceeds 10 MB.",
    pdfTooBig:
      "PDF exceeds 3.5 MB. Please compress it or upload a photo instead.",
    firstName: "First Name",
    lastName: "Last Name",
    phone: "Phone Number",
    phoneMissing: "Please enter your phone number.",
    countryMissing: "Please select a destination country.",
    passport: "Passport Number",
    country: "Destination Country",
    visaType: "Visa Type",
    types: ["Tourist", "Business", "Student", "Family Visit", "Medical"],
    notes: "Notes (Optional)",
    notesPlaceholder: "Preferred dates, number of travelers...",
    submit: "Submit Application",
    loading: "Submitting...",
    successMsg: "Your application has been successfully submitted!",
    refLabel: "Tracking Reference:",
    contactSoon: "will contact you very soon on your phone number.",
    errorGeneric: "An error occurred. Please try again.",
    errorNetwork: "Connection error. Please try again.",
  },
  ar: {
    backStore: "العودة إلى الموقع",
    agencyFallback: "وكالة سياحة وأسفار",
    apply: "طلب تأشيرة",
    subtitle: "يرجى ملء النموذج أدناه لبدء الإجراءات الخاصة بك.",
    personalInfo: "المعلومات الشخصية",
    tripInfo: "تفاصيل التأشيرة المطلوبة",
    docsTitle: "الوثائق المرفقة (صورة شمسية ونسخة الجواز)",
    docsSubtitle: "اختياري لكنه يُنصح به لتسريع معالجة الملف.",
    uploadPhoto: "صورة شمسية",
    uploadPass: "نسخة جواز السفر",
    dragDrop: "اضغط أو اسحب الملف هنا",
    sizeRule: "JPG أو PNG أو PDF",
    remove: "حذف",
    fileTooBig: "حجم الملف يتجاوز 10 ميغابايت.",
    pdfTooBig: "ملف PDF يتجاوز 3.5 ميغابايت. يرجى ضغطه أو إرسال صورة.",
    firstName: "الاسم",
    lastName: "اللقب",
    phone: "رقم الهاتف",
    phoneMissing: "يرجى إدخال رقم الهاتف.",
    countryMissing: "يرجى اختيار بلد الوجهة.",
    passport: "رقم جواز السفر",
    country: "بلد الوجهة",
    visaType: "نوع التأشيرة",
    types: ["سياحية", "أعمال", "دراسة", "زيارة عائلية", "علاج"],
    notes: "ملاحظات (اختياري)",
    notesPlaceholder: "التواريخ المقترحة، عدد الأشخاص...",
    submit: "إرسال الطلب",
    loading: "جاري الإرسال...",
    successMsg: "تم إرسال طلبك بنجاح!",
    refLabel: "مرجع المتابعة :",
    contactSoon: "سيتواصل معك فريقنا قريباً جداً على رقم هاتفك.",
    errorGeneric: "حدث خطأ غير متوقع. يرجى المحاولة مجدداً.",
    errorNetwork: "خطأ في الاتصال. يرجى المحاولة مجدداً.",
  },
};

async function prepareUploadDataUrl(
  file: File,
  pdfErrorMsg: string
): Promise<string> {
  if (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  ) {
    if (file.size > 3.5 * 1024 * 1024) {
      throw new Error(pdfErrorMsg);
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("PDF read error"));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 1200;
        let w = img.width;
        let h = img.height;
        if (w > MAX || h > MAX) {
          if (w > h) {
            h = Math.round((h * MAX) / w);
            w = MAX;
          } else {
            w = Math.round((w * MAX) / h);
            h = MAX;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(String(reader.result || ""));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => resolve(String(reader.result || ""));
      img.src = String(reader.result || "");
    };
    reader.onerror = () => reject(new Error("Image read error"));
    reader.readAsDataURL(file);
  });
}

export default function VisaFormClient({ agency }: { agency: any }) {
  const [lang, setLang] = useState<"fr" | "en" | "ar">("fr");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [trackingRef, setTrackingRef] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(
    null
  );
  const [passportDoc, setPassportDoc] = useState<{
    file: File;
    preview: string;
  } | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);

  const t = dict[lang];
  const isAr = lang === "ar";
  const cleanAddress = formatAgencyAddress(agency?.address);

  const handleFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "photo" | "pass"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert(t.fileTooBig);
      return;
    }
    const preview = URL.createObjectURL(file);
    if (kind === "photo") setPhoto({ file, preview });
    else setPassportDoc({ file, preview });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!phone.trim()) {
      setErrorMsg(t.phoneMissing);
      return;
    }
    if (!country.trim()) {
      setErrorMsg(t.countryMissing);
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData(e.currentTarget);
      formData.set("phone", phone.trim());
      formData.set("country", country.trim());

      if (photo) {
        const photoDataUrl = await prepareUploadDataUrl(photo.file, t.pdfTooBig);
        formData.append("photoDataUrl", photoDataUrl);
        formData.append("photoName", photo.file.name);
      }
      if (passportDoc) {
        const passportDataUrl = await prepareUploadDataUrl(
          passportDoc.file,
          t.pdfTooBig
        );
        formData.append("passportDataUrl", passportDataUrl);
        formData.append("passName", passportDoc.file.name);
      }

      const result = await submitVisaApplication(agency.id, formData);

      setIsSubmitting(false);

      if (result.success) {
        setTrackingRef(result.ref || null);
        setIsSubmitted(true);
      } else {
        setErrorMsg(result.error || t.errorGeneric);
      }
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMsg(err?.message || t.errorNetwork);
    }
  };

  return (
    <div
      className="force-light min-h-screen w-full overflow-x-hidden bg-[#FAF9F6] text-slate-800 flex flex-col"
      dir={isAr ? "rtl" : "ltr"}
    >
      <div className="max-w-4xl mx-auto w-full flex-1 px-3 sm:px-5 py-6 sm:py-10">
        {/* BOUTON RETOUR VITRINE */}
        <div className="mb-4">
          <Link
            href={`/agence/${agency.id}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-sky-400 hover:text-sky-700 text-xs font-black shadow-sm transition-colors"
          >
            <ArrowLeft className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`} />
            <span>{t.backStore}</span>
          </Link>
        </div>

        {/* HEADER DE L'AGENCE & LANGUES */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 bg-white p-5 sm:p-6 rounded-[1.75rem] sm:rounded-[2rem] shadow-lg border border-slate-200/70 mb-6 sm:mb-8">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-sky-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-sky-500/20 flex-shrink-0">
              <Building2 className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight truncate">
                {agency.name || t.agencyFallback}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-2 text-xs font-bold text-slate-600">
                {cleanAddress && (
                  <span className="inline-flex items-center gap-1.5 bg-slate-100 px-3 py-1 rounded-full">
                    <MapPin className="w-3.5 h-3.5 text-sky-600 flex-shrink-0" />
                    <span className="truncate max-w-[220px] sm:max-w-xs">
                      {cleanAddress}
                    </span>
                  </span>
                )}
                {agency.phone && (
                  <span
                    className="inline-flex items-center gap-1.5 bg-slate-100 px-3 py-1 rounded-full"
                    dir="ltr"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    {agency.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/70 self-end md:self-auto flex-shrink-0">
            {(["fr", "en", "ar"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-black transition-all ${
                  lang === l
                    ? "bg-white text-sky-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {l === "fr" ? "FR" : l === "en" ? "EN" : "العربية"}
              </button>
            ))}
          </div>
        </div>

        {/* FORMULAIRE CENTRAL */}
        <div className="bg-white p-5 sm:p-8 md:p-12 rounded-[2rem] sm:rounded-[2.5rem] shadow-xl border border-slate-200/70 overflow-visible">
          {isSubmitted ? (
            <div className="flex flex-col items-center justify-center py-14 sm:py-16 text-center space-y-5">
              <div className="w-20 h-20 sm:w-24 sm:h-24 bg-emerald-100 rounded-full flex items-center justify-center shadow-lg shadow-emerald-100">
                <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-600" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                {t.successMsg}
              </h2>
              {trackingRef && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-sky-50 border border-sky-200 text-sm font-bold text-slate-700">
                  <span>{t.refLabel}</span>
                  <span
                    dir="ltr"
                    className="font-mono font-black text-sky-700 text-base"
                  >
                    #{trackingRef}
                  </span>
                </div>
              )}
              <p className="text-slate-500 font-medium max-w-md text-sm sm:text-base">
                <strong className="text-slate-800">{agency.name}</strong>{" "}
                {t.contactSoon}
              </p>
              <Link
                href={`/agence/${agency.id}`}
                className="mt-2 px-6 py-3 rounded-2xl bg-slate-900 hover:bg-sky-600 text-white font-black text-sm transition-colors"
              >
                {t.backStore}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="text-center max-w-2xl mx-auto">
                <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight mb-2">
                  {t.apply}
                </h2>
                <p className="text-slate-500 text-sm sm:text-base font-medium">
                  {t.subtitle}
                </p>
              </div>

              {errorMsg && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold text-center">
                  {errorMsg}
                </div>
              )}

              {/* BLOC 1 : IDENTITÉ */}
              <div className="space-y-5 bg-slate-50/80 p-5 sm:p-7 rounded-3xl border border-slate-200/70">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-sky-100 rounded-xl text-sky-700">
                    <User className="w-5 h-5" />
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-800">
                    {t.personalInfo}
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase text-slate-600">
                      {t.firstName} *
                    </label>
                    <input
                      required
                      name="firstName"
                      type="text"
                      className="w-full bg-white border-2 border-slate-200 focus:border-sky-500 rounded-2xl px-4 py-3.5 outline-none transition-all font-bold text-sm text-slate-800 placeholder-slate-400"
                      placeholder={t.firstName}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase text-slate-600">
                      {t.lastName} *
                    </label>
                    <input
                      required
                      name="lastName"
                      type="text"
                      className="w-full bg-white border-2 border-slate-200 focus:border-sky-500 rounded-2xl px-4 py-3.5 outline-none transition-all font-bold text-sm text-slate-800 placeholder-slate-400"
                      placeholder={t.lastName}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase text-slate-600">
                      {t.phone} *
                    </label>
                    <PhoneInput
                      name="phone"
                      value={phone}
                      onChange={setPhone}
                      required
                      lang={lang}
                      variant="light"
                      placeholder="550 12 34 56"
                      className="bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase text-slate-600">
                      {t.passport} *
                    </label>
                    <input
                      required
                      name="passport"
                      type="text"
                      dir="ltr"
                      className="w-full bg-white border-2 border-slate-200 focus:border-sky-500 rounded-2xl px-4 py-3.5 outline-none transition-all font-bold text-sm text-slate-800 uppercase placeholder-slate-400"
                      placeholder="Ex: 123456789"
                    />
                  </div>
                </div>
              </div>

              {/* BLOC 2 : DÉTAILS VISA */}
              <div className="space-y-5 bg-slate-50/80 p-5 sm:p-7 rounded-3xl border border-slate-200/70">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-100 rounded-xl text-indigo-700">
                    <Globe className="w-5 h-5" />
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-800">
                    {t.tripInfo}
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase text-slate-600">
                      {t.country} *
                    </label>
                    <CountrySelect
                      name="country"
                      value={country}
                      onChange={setCountry}
                      required
                      lang={lang}
                      variant="light"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase text-slate-600">
                      {t.visaType}
                    </label>
                    <select
                      name="type"
                      defaultValue={t.types[0]}
                      className="w-full bg-white border-2 border-slate-200 focus:border-sky-500 rounded-2xl px-4 py-4 sm:py-5 outline-none transition-all font-bold text-sm text-slate-800"
                    >
                      {t.types.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2 space-y-1.5">
                    <label className="text-xs font-black uppercase text-slate-600">
                      {t.notes}
                    </label>
                    <textarea
                      name="notes"
                      rows={3}
                      className="w-full bg-white border-2 border-slate-200 focus:border-sky-500 rounded-2xl px-4 py-3.5 outline-none transition-all font-medium text-sm text-slate-800 placeholder-slate-400 resize-none"
                      placeholder={t.notesPlaceholder}
                    />
                  </div>
                </div>
              </div>

              {/* BLOC 3 : PIÈCES JOINTES (PHOTO D'IDENTITÉ & PASSEPORT) */}
              <div className="space-y-4 bg-slate-50/80 p-5 sm:p-7 rounded-3xl border border-slate-200/70">
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
                    <FileImage className="w-5 h-5 text-sky-600" />
                    <span>{t.docsTitle}</span>
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    {t.docsSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="relative overflow-hidden bg-white border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-sky-500 transition-colors">
                    <input
                      type="file"
                      ref={photoRef}
                      onChange={(e) => handleFile(e, "photo")}
                      accept="image/*"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                    />
                    {photo ? (
                      <div className="relative z-10 flex flex-col items-center">
                        <img
                          src={photo.preview}
                          alt={t.uploadPhoto}
                          className="w-28 h-28 object-cover rounded-xl shadow-md border-2 border-white mb-3"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setPhoto(null);
                            if (photoRef.current) photoRef.current.value = "";
                          }}
                          className="bg-rose-100 text-rose-600 px-3.5 py-1.5 rounded-full text-xs font-black z-30 relative hover:bg-rose-200"
                        >
                          {t.remove}
                        </button>
                      </div>
                    ) : (
                      <div className="pointer-events-none">
                        <UploadCloud className="w-9 h-9 text-sky-500 mx-auto mb-2" />
                        <p className="text-sm font-black text-slate-800">
                          {t.uploadPhoto}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          {t.dragDrop} ({t.sizeRule})
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="relative overflow-hidden bg-white border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-sky-500 transition-colors">
                    <input
                      type="file"
                      ref={passRef}
                      onChange={(e) => handleFile(e, "pass")}
                      accept="image/*,.pdf"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                    />
                    {passportDoc ? (
                      <div className="relative z-10 flex flex-col items-center">
                        {passportDoc.file.type === "application/pdf" ? (
                          <div className="w-40 h-28 rounded-xl bg-indigo-50 border border-indigo-200 mb-3 flex flex-col items-center justify-center p-2">
                            <FileText className="w-7 h-7 text-indigo-600 mb-1" />
                            <span className="text-[11px] font-bold text-indigo-900 truncate max-w-full">
                              {passportDoc.file.name}
                            </span>
                          </div>
                        ) : (
                          <img
                            src={passportDoc.preview}
                            alt={t.uploadPass}
                            className="w-40 h-28 object-cover rounded-xl shadow-md border-2 border-white mb-3"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setPassportDoc(null);
                            if (passRef.current) passRef.current.value = "";
                          }}
                          className="bg-rose-100 text-rose-600 px-3.5 py-1.5 rounded-full text-xs font-black z-30 relative hover:bg-rose-200"
                        >
                          {t.remove}
                        </button>
                      </div>
                    ) : (
                      <div className="pointer-events-none">
                        <FileImage className="w-9 h-9 text-indigo-500 mx-auto mb-2" />
                        <p className="text-sm font-black text-slate-800">
                          {t.uploadPass}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          {t.dragDrop} ({t.sizeRule})
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 disabled:opacity-60 text-white font-black text-base sm:text-lg py-4 sm:py-5 rounded-2xl shadow-xl shadow-sky-500/20 transition-all flex items-center justify-center gap-3"
              >
                <span>{isSubmitting ? t.loading : t.submit}</span>
                {!isSubmitting && (
                  <Send className={`w-5 h-5 ${isAr ? "rotate-180" : ""}`} />
                )}
              </button>
            </form>
          )}
        </div>
      </div>

      <InventraFooter variant="light" lang={lang} />
    </div>
  );
}
"use client";

import { useState, useRef } from "react";
import {
  CheckCircle2,
  Send,
  UploadCloud,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  FileImage,
  Briefcase,
  Globe2,
} from "lucide-react";
import { submitVisaApplication } from "./actions";
import { InventraFooter } from "@/components/inventra-brand";

const GENERIC_COUNTRY_VALUES = new Set([
  "",
  "non défini",
  "non defini",
  "à définir",
  "a definir",
  "tous",
  "tous les pays",
  "au choix",
  "libre",
  "all",
  "any",
  "aucun",
  "none",
  "-",
  "—",
]);

const dict = {
  fr: {
    title: "Dossier Visa",
    subtitle: "Traitement rapide et sécurisé",
    step1: "Identité",
    step2: "Profil",
    step3: "Documents",
    step4: "Confirmation",
    step4Desc:
      "Vos informations, votre profil et vos documents sont prêts à être transmis de manière sécurisée à notre équipe.",
    fname: "Prénom",
    lname: "Nom",
    phone: "Téléphone",
    pass: "N° Passeport",
    country: "Pays de destination souhaité",
    countryPlaceholder: "Ex: France (Schengen), Espagne, Turquie, Dubaï, Canada...",
    notes: "Vos remarques (Optionnel)",
    prof: "Votre Situation Professionnelle",
    profList: ["Étudiant", "Employé", "Indépendant", "Retraité", "Sans emploi"],
    history: "Historique de Visa (Pour ce pays)",
    histList: [
      "Jamais demandé (Première fois)",
      "Visa déjà obtenu dans le passé",
      "Visa refusé précédemment",
    ],
    uploadPhoto: "Photo d'identité",
    uploadPass: "Copie du Passeport",
    dragDrop: "Glissez ou cliquez",
    sizeRule: "Max 5MB",
    fileReady: "Prêt à l'envoi",
    remove: "Retirer",
    next: "Suivant",
    prev: "Retour",
    submit: "Transmettre le dossier",
    loading: "Envoi en cours...",
    success: "Dossier Transmis !",
    successSub: "Réf. de suivi :",
  },
  en: {
    title: "Visa Application",
    subtitle: "Fast and secure processing",
    step1: "Identity",
    step2: "Profile",
    step3: "Documents",
    step4: "Confirmation",
    step4Desc:
      "Your details, profile, and documents are ready to be securely submitted to our team.",
    fname: "First Name",
    lname: "Last Name",
    phone: "Phone",
    pass: "Passport No.",
    country: "Desired Destination Country",
    countryPlaceholder: "e.g. France (Schengen), Spain, Turkey, Dubai, Canada...",
    notes: "Your remarks (Optional)",
    prof: "Current Professional Status",
    profList: ["Student", "Employed", "Freelance", "Retired", "Unemployed"],
    history: "Visa History (For this country)",
    histList: [
      "Never applied (First time)",
      "Visa obtained in the past",
      "Visa previously refused",
    ],
    uploadPhoto: "Passport Photo",
    uploadPass: "Passport Copy",
    dragDrop: "Drag file or click",
    sizeRule: "Max 5MB",
    fileReady: "Ready to send",
    remove: "Remove",
    next: "Next",
    prev: "Back",
    submit: "Submit Application",
    loading: "Uploading...",
    success: "Application Submitted!",
    successSub: "Tracking Ref:",
  },
  ar: {
    title: "ملف التأشيرة",
    subtitle: "معالجة سريعة وآمنة",
    step1: "الهوية",
    step2: "الملف الشخصي",
    step3: "الوثائق",
    step4: "تأكيد الإرسال",
    step4Desc:
      "معلوماتك وملفك الشخصي والوثائق المرفقة جاهزة للإرسال الآمن إلى فريقنا المختص.",
    fname: "الاسم",
    lname: "اللقب",
    phone: "الهاتف",
    pass: "رقم الجواز",
    country: "بلد الوجهة المطلوب",
    countryPlaceholder: "مثال: فرنسا (شنغن)، إسبانيا، تركيا، دبي، كندا...",
    notes: "ملاحظات (اختياري)",
    prof: "الوضع المهني الحالي",
    profList: ["طالب", "موظف", "عمل حر", "متقاعد", "بدون عمل"],
    history: "تاريخ التأشيرات (لهذا البلد)",
    histList: [
      "أول مرة (لم يسبق لي الطلب)",
      "سبق لي الحصول على تأشيرة",
      "تم رفض طلبي سابقاً",
    ],
    uploadPhoto: "صورة شمسية",
    uploadPass: "نسخة الجواز",
    dragDrop: "اسحب أو اضغط",
    sizeRule: "الحد الأقصى 5MB",
    fileReady: "جاهز للإرسال",
    remove: "حذف",
    next: "التالي",
    prev: "رجوع",
    submit: "إرسال الملف",
    loading: "جاري الإرسال...",
    success: "تم إرسال الملف!",
    successSub: "مرجع التتبع :",
  },
};

async function prepareUploadDataUrl(file: File): Promise<string> {
  if (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  ) {
    if (file.size > 3.5 * 1024 * 1024) {
      throw new Error(
        "Le fichier PDF dépasse 3,5 Mo. Veuillez le compresser ou envoyer une photo."
      );
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Lecture PDF impossible"));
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
    reader.onerror = () => reject(new Error("Lecture image impossible"));
    reader.readAsDataURL(file);
  });
}

export default function VisaFormClient({
  agency,
  visaOffer,
}: {
  agency: any;
  visaOffer: any;
}) {
  const [lang, setLang] = useState<"fr" | "en" | "ar">("fr");
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    ref?: string;
    documentsSaved?: number;
  } | null>(null);

  const rawOfferCountry = String(visaOffer?.country || "").trim();
  const hasSpecificCountry = !GENERIC_COUNTRY_VALUES.has(
    rawOfferCountry.toLowerCase()
  );

  const [clientCountry, setClientCountry] = useState("");
  const [occupation, setOccupation] = useState("");
  const [visaHistory, setVisaHistory] = useState("");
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

  const handleFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "photo" | "pass"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert(
        isAr
          ? "حجم الملف يتجاوز 10 ميغابايت."
          : "Le fichier dépasse la taille maximale de 10 Mo."
      );
      return;
    }
    const preview = URL.createObjectURL(file);
    if (type === "photo") {
      setPhoto({ file, preview });
    } else {
      setPassportDoc({ file, preview });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step === 1 && !hasSpecificCountry && !clientCountry.trim()) {
      return alert(
        isAr
          ? "يرجى إدخال بلد الوجهة المطلوب."
          : "Veuillez saisir votre pays de destination."
      );
    }
    if (step === 2 && (!occupation || !visaHistory)) {
      return alert(
        isAr
          ? "يرجى اختيار المهنة وتاريخ التأشيرات"
          : "Veuillez sélectionner votre situation et historique."
      );
    }
    if (step < 4) return setStep(step + 1);

    setIsSubmitting(true);
    try {
      const formData = new FormData(e.currentTarget);
      formData.set(
        "country",
        hasSpecificCountry ? rawOfferCountry : clientCountry.trim()
      );
      formData.append("occupation", occupation);
      formData.append("visaHistory", visaHistory);

      if (photo) {
        const photoDataUrl = await prepareUploadDataUrl(photo.file);
        formData.append("photoDataUrl", photoDataUrl);
        formData.append("photoName", photo.file.name);
      }
      if (passportDoc) {
        const passportDataUrl = await prepareUploadDataUrl(passportDoc.file);
        formData.append("passportDataUrl", passportDataUrl);
        formData.append("passName", passportDoc.file.name);
      }

      const res = await submitVisaApplication(
        agency.id,
        visaOffer.id,
        formData
      );

      if (res?.success) {
        setResult({
          success: true,
          ref: res.ref,
          documentsSaved: res.documentsSaved,
        });
      } else {
        alert(res?.error || "Erreur lors de l'enregistrement du dossier.");
      }
    } catch (err: any) {
      console.error("Erreur envoi dossier Visa :", err);
      alert(
        err?.message ||
          "Erreur lors de l'envoi des documents. Veuillez réessayer."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="force-light max-w-4xl mx-auto px-3 sm:px-6 pb-10 w-full"
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* BARRE AGENCE + LANGUE */}
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 mb-6 sm:mb-10 mt-2 sm:mt-6">
        <div className="bg-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl sm:rounded-full shadow-lg border border-slate-200 font-black text-indigo-900 text-base sm:text-xl flex items-center justify-center sm:justify-start gap-2.5 min-w-0">
          <Globe2 className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-500 flex-shrink-0" />
          <span className="truncate">{agency.name}</span>
        </div>

        <div className="flex self-center sm:self-auto bg-slate-200 p-1 rounded-full shadow-inner border border-slate-300 flex-shrink-0">
          {(["fr", "en", "ar"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${
                lang === l
                  ? "bg-white text-indigo-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {l === "fr" ? "FR" : l === "en" ? "EN" : "عربي"}
            </button>
          ))}
        </div>
      </div>

      {/* CARTE FORMULAIRE */}
      <div className="bg-white rounded-[1.75rem] sm:rounded-[3rem] p-5 sm:p-8 md:p-14 shadow-[0_20px_60px_rgba(0,0,0,0.05)] border border-slate-100 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-cyan-400 to-indigo-600"></div>

        {result?.success ? (
          <div className="text-center py-10 sm:py-16 animate-in zoom-in">
            <div className="w-20 h-20 sm:w-24 sm:h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/20">
              <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-500" />
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-800 mb-3">
              {t.success}
            </h2>
            <p className="text-slate-500 font-bold mb-6 flex flex-wrap items-center justify-center gap-2">
              <span>{t.successSub}</span>
              <span
                dir="ltr"
                className="text-indigo-600 bg-indigo-50 px-4 py-1.5 rounded-xl text-lg sm:text-xl font-mono"
              >
                {result.ref}
              </span>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-7 sm:space-y-10">
            <div className="text-center mb-6 sm:mb-10">
              <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                {t.title}
              </h2>
              <p className="text-slate-500 mt-1.5 text-sm sm:text-base font-medium">
                {t.subtitle}
              </p>
            </div>

            {/* ÉTAPES */}
            <div className="flex justify-between relative mb-8 sm:mb-12 max-w-lg mx-auto px-1">
              <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 -translate-y-1/2"></div>
              <div
                className="absolute top-1/2 start-0 h-1 bg-indigo-600 -translate-y-1/2 transition-all duration-500"
                style={{ width: `${((step - 1) / 3) * 100}%` }}
              ></div>
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`relative z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-black text-sm sm:text-lg transition-all ${
                    step >= i
                      ? "bg-indigo-600 text-white shadow-lg sm:scale-110"
                      : "bg-white border-[3px] border-slate-200 text-slate-400"
                  }`}
                >
                  {i}
                </div>
              ))}
            </div>

            {/* ÉTAPE 1 */}
            <div
              className={`space-y-4 sm:space-y-6 animate-in fade-in duration-500 ${
                step === 1 ? "block" : "hidden"
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                <input
                  required={step === 1}
                  name="firstName"
                  className="w-full bg-slate-50 border-2 border-slate-200 focus:border-indigo-500 rounded-2xl p-4 sm:p-5 font-bold outline-none shadow-inner"
                  placeholder={t.fname}
                />
                <input
                  required={step === 1}
                  name="lastName"
                  className="w-full bg-slate-50 border-2 border-slate-200 focus:border-indigo-500 rounded-2xl p-4 sm:p-5 font-bold outline-none shadow-inner"
                  placeholder={t.lname}
                />
                <input
                  required={step === 1}
                  name="phone"
                  className={`w-full bg-slate-50 border-2 border-slate-200 focus:border-indigo-500 rounded-2xl p-4 sm:p-5 font-bold outline-none shadow-inner ${
                    isAr ? "text-right" : "text-left"
                  }`}
                  placeholder={t.phone}
                  dir="ltr"
                />
                <input
                  required={step === 1}
                  name="passport"
                  className="w-full bg-slate-50 border-2 border-slate-200 focus:border-indigo-500 rounded-2xl p-4 sm:p-5 font-bold outline-none shadow-inner uppercase"
                  placeholder={t.pass}
                />

                {/* AFFICHÉ UNIQUEMENT SI L'AGENCE N'A PAS CHOISI DE PAYS SPÉCIFIQUE */}
                {!hasSpecificCountry && (
                  <div className="md:col-span-2 space-y-1.5">
                    <label className="text-xs font-black uppercase text-slate-500 px-1 block">
                      {t.country} *
                    </label>
                    <input
                      required={step === 1 && !hasSpecificCountry}
                      name="country"
                      list="visa-countries-suggestions"
                      value={clientCountry}
                      onChange={(e) => setClientCountry(e.target.value)}
                      className={`w-full bg-slate-50 border-2 border-slate-200 focus:border-indigo-500 rounded-2xl p-4 sm:p-5 font-bold outline-none shadow-inner ${
                        isAr ? "text-right" : "text-left"
                      }`}
                      placeholder={t.countryPlaceholder}
                    />
                    <datalist id="visa-countries-suggestions">
                      <option value="France (Schengen)" />
                      <option value="Espagne (Schengen)" />
                      <option value="Italie (Schengen)" />
                      <option value="Allemagne (Schengen)" />
                      <option value="Turquie" />
                      <option value="Dubaï (Émirats)" />
                      <option value="Canada" />
                      <option value="Royaume-Uni" />
                      <option value="États-Unis (USA)" />
                      <option value="Qatar" />
                      <option value="Égypte" />
                      <option value="Chine" />
                    </datalist>
                  </div>
                )}

                <div className="md:col-span-2 relative mt-1">
                  <textarea
                    name="notes"
                    rows={3}
                    className={`w-full bg-slate-50 border-2 border-slate-200 focus:border-indigo-500 rounded-2xl p-4 sm:p-5 font-bold outline-none resize-none transition-colors ${
                      isAr ? "text-right" : "text-left"
                    }`}
                    placeholder={t.notes}
                  />
                </div>
              </div>
            </div>

            {/* ÉTAPE 2 */}
            <div
              className={`space-y-7 sm:space-y-10 animate-in fade-in duration-500 ${
                step === 2 ? "block" : "hidden"
              }`}
            >
              <div>
                <h3 className="text-lg sm:text-xl font-black text-slate-800 mb-4 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-500 flex-shrink-0" />{" "}
                  {t.prof}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
                  {t.profList.map((prof) => (
                    <button
                      type="button"
                      key={prof}
                      onClick={() => setOccupation(prof)}
                      className={`p-3.5 sm:p-4 rounded-2xl border-2 font-bold transition-all text-sm ${
                        occupation === prof
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md"
                          : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                      }`}
                    >
                      {prof}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-slate-800 mb-4 flex items-center gap-2">
                  <Globe2 className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-500 flex-shrink-0" />{" "}
                  {t.history}
                </h3>
                <div className="flex flex-col gap-3">
                  {t.histList.map((hist, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setVisaHistory(hist)}
                      className={`p-4 sm:p-5 rounded-2xl border-2 font-bold transition-all text-start flex items-center gap-3.5 text-sm sm:text-base ${
                        visaHistory === hist
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md"
                          : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          visaHistory === hist
                            ? "border-indigo-600"
                            : "border-slate-300"
                        }`}
                      >
                        {visaHistory === hist && (
                          <div className="w-2.5 h-2.5 bg-indigo-600 rounded-full"></div>
                        )}
                      </div>
                      <span>{hist}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* ÉTAPE 3 */}
            <div
              className={`space-y-6 animate-in fade-in duration-500 ${
                step === 3 ? "block" : "hidden"
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                <div className="relative overflow-hidden bg-slate-50 border-2 border-dashed border-slate-300 rounded-[1.5rem] sm:rounded-[2rem] p-6 sm:p-8 text-center hover:border-indigo-500 transition-colors group">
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
                        className="w-28 h-28 sm:w-32 sm:h-32 object-cover rounded-2xl shadow-xl border-4 border-white mb-4"
                        alt="preview"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPhoto(null);
                          if (photoRef.current) photoRef.current.value = "";
                        }}
                        className="bg-rose-100 text-rose-600 px-4 py-2 rounded-full text-sm font-bold z-30 relative hover:bg-rose-200"
                      >
                        {t.remove}
                      </button>
                    </div>
                  ) : (
                    <div className="relative z-10 pointer-events-none">
                      <UploadCloud className="w-10 h-10 sm:w-12 sm:h-12 text-indigo-400 mx-auto mb-3 group-hover:scale-110 transition-transform" />
                      <h3 className="text-base sm:text-lg font-black text-slate-700">
                        {t.uploadPhoto}
                      </h3>
                      <p className="text-slate-400 text-xs sm:text-sm mt-1">
                        {t.dragDrop} ({t.sizeRule})
                      </p>
                    </div>
                  )}
                </div>

                <div className="relative overflow-hidden bg-slate-50 border-2 border-dashed border-slate-300 rounded-[1.5rem] sm:rounded-[2rem] p-6 sm:p-8 text-center hover:border-indigo-500 transition-colors group">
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
                        <div className="w-full max-w-[12rem] h-28 sm:h-32 rounded-2xl bg-indigo-50 border-4 border-white shadow-xl mb-4 flex flex-col items-center justify-center p-3">
                          <FileImage className="w-8 h-8 text-indigo-600 mb-1" />
                          <span className="text-xs font-bold text-indigo-900 truncate max-w-full">
                            {passportDoc.file.name}
                          </span>
                        </div>
                      ) : (
                        <img
                          src={passportDoc.preview}
                          className="w-full max-w-[12rem] h-28 sm:h-32 object-cover rounded-2xl shadow-xl border-4 border-white mb-4"
                          alt="preview"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setPassportDoc(null);
                          if (passRef.current) passRef.current.value = "";
                        }}
                        className="bg-rose-100 text-rose-600 px-4 py-2 rounded-full text-sm font-bold z-30 relative hover:bg-rose-200"
                      >
                        {t.remove}
                      </button>
                    </div>
                  ) : (
                    <div className="relative z-10 pointer-events-none">
                      <FileImage className="w-10 h-10 sm:w-12 sm:h-12 text-indigo-400 mx-auto mb-3 group-hover:scale-110 transition-transform" />
                      <h3 className="text-base sm:text-lg font-black text-slate-700">
                        {t.uploadPass}
                      </h3>
                      <p className="text-slate-400 text-xs sm:text-sm mt-1">
                        {t.dragDrop} ({t.sizeRule})
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ÉTAPE 4 */}
            <div
              className={`animate-in fade-in duration-500 ${
                step === 4 ? "block" : "hidden"
              }`}
            >
              <div className="bg-indigo-50 border-2 border-indigo-100 p-6 sm:p-8 rounded-[1.5rem] sm:rounded-[2rem] text-center">
                <ShieldCheck className="w-16 h-16 sm:w-20 sm:h-20 text-indigo-500 mx-auto mb-4 sm:mb-6" />
                <h3 className="text-xl sm:text-2xl font-black text-slate-800 mb-2">
                  {t.step4}
                </h3>
                <p className="text-slate-600 text-sm sm:text-base font-medium">
                  {t.step4Desc}
                </p>
                {hasSpecificCountry && (
                  <input type="hidden" name="country" value={rawOfferCountry} />
                )}
              </div>
            </div>

            {/* NAVIGATION ÉTAPES */}
            <div className="flex gap-3 sm:gap-4 pt-5 sm:pt-6 border-t border-slate-100 mt-6 sm:mt-10">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="px-5 sm:px-8 py-4 sm:py-5 rounded-2xl bg-slate-100 font-black text-slate-600 hover:bg-slate-200 transition-colors flex items-center justify-center gap-2 flex-shrink-0"
                >
                  <ArrowLeft
                    className={`w-5 h-5 ${isAr ? "rotate-180" : ""}`}
                  />
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-slate-900 hover:bg-indigo-600 text-white font-black text-base sm:text-lg py-4 sm:py-5 px-4 rounded-2xl flex items-center justify-center gap-2.5 sm:gap-3 shadow-xl shadow-slate-900/20 transition-all hover:-translate-y-0.5"
              >
                <span className="truncate">
                  {isSubmitting ? t.loading : step < 4 ? t.next : t.submit}
                </span>
                {!isSubmitting &&
                  (step < 4 ? (
                    <ArrowRight
                      className={`w-5 h-5 flex-shrink-0 ${
                        isAr ? "rotate-180" : ""
                      }`}
                    />
                  ) : (
                    <Send
                      className={`w-5 h-5 flex-shrink-0 ${
                        isAr ? "rotate-180" : ""
                      }`}
                    />
                  ))}
              </button>
            </div>
          </form>
        )}
      </div>

      <InventraFooter variant="light" lang={lang} />
    </div>
  );
}
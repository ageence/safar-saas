"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ScanLine,
  Upload,
  Camera,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Save,
  PlaneTakeoff,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import {
  extractPassportDataAction,
  saveScannedClientAction,
} from "./scan-passport-action";

function compressImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Erreur lecture fichier"));
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error("Image invalide"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 1200;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = base64;
    };
    reader.readAsDataURL(file);
  });
}

function getPassportExpiryWarning(expiryStr: string): string | null {
  if (!expiryStr) return null;
  const expiry = new Date(expiryStr);
  if (Number.isNaN(expiry.getTime())) return null;

  const now = new Date();
  const sixMonthsLater = new Date();
  sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);

  if (expiry < now) {
    return "Passeport EXPIRÉ ! Renouvellement obligatoire avant tout voyage.";
  }
  if (expiry < sixMonthsLater) {
    return "Attention : ce passeport expire dans moins de 6 mois (risque de refus visa / embarquement).";
  }
  return null;
}

export function ScanPassportDialog({
  offers = [],
  onCreated,
}: {
  offers?: { id: string; title: string; price?: number }[];
  onCreated?: (hasBooking: boolean) => void;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const isAr = String(lang) === "ar";
  const isEn = String(lang) === "en";

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanDone, setScanDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [form, setForm] = useState({
    lastName: "",
    firstName: "",
    phone: "",
    passport: "",
    nationality: "",
    birthDate: "",
    passportExpiry: "",
    email: "",
    offerId: "",
  });

  const resetAll = () => {
    setPreviewUrl(null);
    setScanning(false);
    setSaving(false);
    setScanDone(false);
    setErrorMsg("");
    setForm({
      lastName: "",
      firstName: "",
      phone: "",
      passport: "",
      nationality: "",
      birthDate: "",
      passportExpiry: "",
      email: "",
      offerId: "",
    });
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg("");
    setScanDone(false);
    setScanning(true);

    try {
      const compressed = await compressImageToBase64(file);
      setPreviewUrl(compressed);

      const res = await extractPassportDataAction(compressed);
      if (res.success && res.data) {
        setForm((prev) => ({
          ...prev,
          firstName: res.data!.firstName || prev.firstName,
          lastName: res.data!.lastName || prev.lastName,
          passport: res.data!.passport || prev.passport,
          nationality: res.data!.nationality || prev.nationality,
          birthDate: res.data!.birthDate || prev.birthDate,
          passportExpiry: res.data!.passportExpiry || prev.passportExpiry,
        }));
        setScanDone(true);
      } else {
        setErrorMsg(res.error || "Impossible de lire le passeport.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Erreur lors du traitement de l'image.");
    } finally {
      setScanning(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSaving(true);

    const res = await saveScannedClientAction({
      ...form,
      offerId: form.offerId || undefined,
    });

    setSaving(false);
    if (res.success) {
      const hasBooking = Boolean(res.bookingId);
      resetAll();
      setOpen(false);
      onCreated?.(hasBooking);
      router.refresh();
    } else {
      setErrorMsg(res.error || "Erreur lors de l'enregistrement.");
    }
  };

  const expiryWarning = getPassportExpiryWarning(form.passportExpiry);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          resetAll();
          setOpen(true);
        }}
        className="w-full sm:w-auto px-5 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black rounded-xl shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all hover:scale-105"
      >
        <ScanLine className="w-5 h-5" />
        <span>
          {isAr
            ? "مسح جواز السفر (OCR)"
            : isEn
            ? "Scan Passport (OCR)"
            : "Scanner Passeport (OCR)"}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            dir={isAr ? "rtl" : "ltr"}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] w-full max-w-2xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col"
          >
            {/* HEADER */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-amber-500/10 to-orange-500/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-2xl bg-amber-400 text-slate-950 shadow-md">
                  <ScanLine className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    {isAr
                      ? "الماسح الذكي لجواز السفر OCR"
                      : isEn
                      ? "Smart Passport OCR Scanner"
                      : "Scanner Passeport Intelligent (OCR)"}
                    <Sparkles className="w-4 h-4 text-amber-500" />
                  </h2>
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {isAr
                      ? "صوّر أو ارفع جواز السفر لاستخراج بيانات الزبون تلقائياً"
                      : "Importez ou photographiez le passeport pour remplir la fiche client automatiquement"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* BODY */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* ZONE UPLOAD / CAMÉRA */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelected}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileSelected}
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 rounded-2xl border-2 border-dashed border-amber-400/50 bg-amber-50/40 dark:bg-amber-500/5 hover:bg-amber-50 dark:hover:bg-amber-500/10 text-amber-700 dark:text-amber-300 font-black text-sm flex items-center justify-center gap-2.5 transition-all"
                >
                  <Upload className="w-5 h-5" />
                  <span>
                    {isAr ? "رفع صورة الجواز" : "Importer photo passeport"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => cameraInputRef.current?.click()}
                  className="p-4 rounded-2xl border-2 border-dashed border-cyan-400/50 bg-cyan-50/40 dark:bg-cyan-500/5 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 font-black text-sm flex items-center justify-center gap-2.5 transition-all"
                >
                  <Camera className="w-5 h-5" />
                  <span>
                    {isAr ? "تصوير بالكاميرا" : "Prendre une photo (Caméra)"}
                  </span>
                </button>
              </div>

              {/* APERÇU & STATUT SCAN */}
              {previewUrl && (
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 max-h-48 flex items-center justify-center">
                  <img
                    src={previewUrl}
                    alt="Aperçu passeport"
                    className="max-h-48 object-contain"
                  />
                  {scanning && (
                    <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-2 text-amber-400">
                      <Loader2 className="w-8 h-8 animate-spin" />
                      <span className="text-xs font-black uppercase tracking-widest">
                        {isAr
                          ? "جاري قراءة جواز السفر بالذكاء الاصطناعي..."
                          : "Analyse OCR du passeport en cours..."}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {scanDone && !scanning && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-black flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>
                    {isAr
                      ? "تم استخراج البيانات! تحقق منها وأضف رقم الهاتف ثم احفظ."
                      : "Données extraites avec succès ! Vérifiez les champs, ajoutez le téléphone et enregistrez."}
                  </span>
                </div>
              )}

              {expiryWarning && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-black flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{expiryWarning}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-bold">
                  {errorMsg}
                </div>
              )}

              {/* FORMULAIRE PRÉ-REMPLI & ÉDITABLE */}
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                      {isAr ? "اللقب *" : "Nom *"}
                    </label>
                    <input
                      required
                      value={form.lastName}
                      onChange={(e) =>
                        setForm({ ...form, lastName: e.target.value })
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                      {isAr ? "الاسم *" : "Prénom *"}
                    </label>
                    <input
                      required
                      value={form.firstName}
                      onChange={(e) =>
                        setForm({ ...form, firstName: e.target.value })
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                      {isAr ? "رقم الهاتف *" : "Téléphone *"}
                    </label>
                    <input
                      required
                      dir="ltr"
                      placeholder="0550..."
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                      {isAr ? "رقم الجواز" : "N° Passeport"}
                    </label>
                    <input
                      dir="ltr"
                      value={form.passport}
                      onChange={(e) =>
                        setForm({ ...form, passport: e.target.value })
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono font-bold text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                      {isAr ? "الجنسية" : "Nationalité"}
                    </label>
                    <input
                      value={form.nationality}
                      onChange={(e) =>
                        setForm({ ...form, nationality: e.target.value })
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                      {isAr ? "تاريخ الميلاد" : "Date naissance"}
                    </label>
                    <input
                      type="date"
                      value={form.birthDate}
                      onChange={(e) =>
                        setForm({ ...form, birthDate: e.target.value })
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
                      {isAr ? "انتهاء الجواز" : "Expiration passeport"}
                    </label>
                    <input
                      type="date"
                      value={form.passportExpiry}
                      onChange={(e) =>
                        setForm({ ...form, passportExpiry: e.target.value })
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                    />
                  </div>
                </div>

                {offers.length > 0 && (
                  <div>
                    <label className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <PlaneTakeoff className="w-3.5 h-3.5 text-amber-500" />
                      {isAr
                        ? "ربط برحلة (اختياري)"
                        : "Associer à un voyage (optionnel)"}
                    </label>
                    <select
                      value={form.offerId}
                      onChange={(e) =>
                        setForm({ ...form, offerId: e.target.value })
                      }
                      className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                    >
                      <option value="">
                        {isAr ? "حفظ الزبون فقط" : "Enregistrer le client seul"}
                      </option>
                      {offers.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.title}
                          {o.price
                            ? ` — ${new Intl.NumberFormat("fr-DZ").format(o.price)} DA`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex-1 py-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm"
                  >
                    {isAr ? "إلغاء" : "Annuler"}
                  </button>
                  <button
                    type="submit"
                    disabled={saving || scanning}
                    className="flex-1 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-black text-sm flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>
                      {saving
                        ? isAr
                          ? "جاري الحفظ..."
                          : "Enregistrement..."
                        : isAr
                        ? "حفظ الزبون"
                        : "Enregistrer le Client"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
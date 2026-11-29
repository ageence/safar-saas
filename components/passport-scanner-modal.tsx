"use client";

import { useState } from "react";
import {
  ScanLine,
  Upload,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  UserPlus,
} from "lucide-react";
import { saveClientFromPassport } from "@/app/actions/scan-client";

export function PassportScannerModal({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    lastName: "",
    firstName: "",
    passport: "",
    birthDate: "",
    passportExpiry: "",
    nationality: "",
    phone: "",
    email: "",
    notes: "",
  });

  if (!isOpen) return null;

  const isExpiringSoon = (() => {
    if (!form.passportExpiry) return false;
    const exp = new Date(form.passportExpiry);
    if (isNaN(exp.getTime())) return false;
    const sixMonths = new Date();
    sixMonths.setMonth(sixMonths.getMonth() + 6);
    return exp <= sixMonths;
  })();

  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => resolve(blob || file),
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setPreviewUrl(URL.createObjectURL(file));
    setIsScanning(true);

    try {
      const compressedBlob = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressedBlob, "passport.jpg");

      const res = await fetch("/api/ai/scan-passport", {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (!data.success) {
        setErrorMsg(data.error || "Erreur lors de la lecture du passeport.");
      } else {
        setForm((prev) => ({
          ...prev,
          lastName: data.data.lastName || prev.lastName,
          firstName: data.data.firstName || prev.firstName,
          passport: data.data.passportNumber || prev.passport,
          birthDate: data.data.birthDate || prev.birthDate,
          passportExpiry: data.data.expiryDate || prev.passportExpiry,
          nationality: data.data.nationality || prev.nationality,
        }));
      }
    } catch {
      setErrorMsg("Erreur réseau pendant l'analyse du passeport.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSaving(true);

    const res = await saveClientFromPassport(form);
    setIsSaving(false);

    if (!res.success) {
      setErrorMsg(res.error || "Impossible d'enregistrer le client.");
      return;
    }

    setSuccessMsg(
      res.mode === "updated"
        ? "Fiche client mise à jour avec succès !"
        : "Nouveau client enregistré avec succès !"
    );
    onSuccess?.();

    setTimeout(() => {
      setSuccessMsg(null);
      setPreviewUrl(null);
      setForm({
        lastName: "",
        firstName: "",
        passport: "",
        birthDate: "",
        passportExpiry: "",
        nationality: "",
        phone: "",
        email: "",
        notes: "",
      });
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 md:p-8 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto space-y-6">
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <ScanLine className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Scanner de Passeport (OCR)
              </h3>
              <p className="text-xs font-bold text-slate-400">
                Extraction automatique + vérification manuelle avant enregistrement
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* UPLOAD PHOTO PASSEPORT */}
        <label className="block border-2 border-dashed border-cyan-400/60 hover:border-cyan-500 bg-cyan-50/40 dark:bg-cyan-950/20 rounded-2xl p-5 text-center cursor-pointer transition-all">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
          {isScanning ? (
            <div className="py-3 flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
              <span className="text-sm font-black text-slate-800 dark:text-white">
                Lecture du passeport en cours...
              </span>
            </div>
          ) : (
            <div className="py-2 flex flex-col items-center gap-1.5">
              <Upload className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
              <span className="text-sm font-black text-slate-800 dark:text-white">
                Choisir ou prendre une photo du passeport
              </span>
              <span className="text-xs font-bold text-slate-400">JPG, PNG, WEBP</span>
            </div>
          )}
        </label>

        {previewUrl && (
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950">
            <img
              src={previewUrl}
              alt="Aperçu passeport"
              className="w-full max-h-44 object-contain mx-auto"
            />
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {successMsg}
          </div>
        )}

        {isExpiringSoon && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
            Ce passeport expire dans moins de 6 mois.
          </div>
        )}

        {/* FORMULAIRE VÉRIFIABLE */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500">Nom *</label>
              <input
                required
                type="text"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold uppercase text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500">Prénom *</label>
              <input
                required
                type="text"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold uppercase text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500">
                N° Passeport
              </label>
              <input
                type="text"
                value={form.passport}
                onChange={(e) => setForm({ ...form, passport: e.target.value })}
                className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono font-bold uppercase text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500">
                Date Naissance
              </label>
              <input
                type="date"
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500">
                Expiration
              </label>
              <input
                type="date"
                value={form.passportExpiry}
                onChange={(e) => setForm({ ...form, passportExpiry: e.target.value })}
                className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500">
                Téléphone *
              </label>
              <input
                required
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0550..."
                className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500">
                Nationalité
              </label>
              <input
                type="text"
                value={form.nationality}
                onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            {isSaving ? "Enregistrement..." : "Valider & Enregistrer le Client"}
          </button>
        </form>
      </div>
    </div>
  );
}
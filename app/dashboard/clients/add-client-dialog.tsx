"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PlusCircle, UserPlus, Save, User, Loader2, PlaneTakeoff } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { createClientAction } from "./actions";

export function AddClientDialog({
  offers = [],
  onCreated,
}: {
  offers?: { id: string; title: string; destination?: string | null; price?: number }[];
  onCreated?: (hasBooking: boolean) => void;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [phone, setPhone] = useState("");
  const [passport, setPassport] = useState("");
  const [source, setSource] = useState("AGENCE");
  const [offerId, setOfferId] = useState("");

  const { t, lang } = useLanguage();
  const isAr = lang === "ar";

  const resetForm = () => {
    setLastName("");
    setFirstName("");
    setPhone("");
    setPassport("");
    setSource("AGENCE");
    setOfferId("");
    setErrorMsg("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    const res = await createClientAction({
      firstName,
      lastName,
      phone,
      passport,
      source,
      offerId: offerId || undefined,
    });

    setSubmitting(false);

    if (res.success) {
      const hasBooking = Boolean(res.bookingId);
      resetForm();
      setIsOpen(false);
      onCreated?.(hasBooking);
      router.refresh();
    } else {
      setErrorMsg(
        res.error ||
          (isAr ? "حدث خطأ أثناء إضافة الزبون." : "Erreur lors de l'ajout du client.")
      );
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) setErrorMsg("");
      }}
    >
      <DialogTrigger className="w-full sm:w-auto px-5 py-3 bg-slate-900 dark:bg-emerald-500 hover:bg-emerald-600 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-bold rounded-xl shadow-lg flex items-center justify-center transition-all hover:scale-105 gap-2">
        <PlusCircle className="w-5 h-5" />
        <span>{t("addClient")}</span>
      </DialogTrigger>

      <DialogContent
        dir={isAr ? "rtl" : "ltr"}
        className="sm:max-w-[600px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.25)] rounded-[2.5rem] p-0 overflow-hidden"
      >
        <div
          className={`bg-gradient-to-r from-emerald-50 to-cyan-50 dark:from-emerald-950/40 dark:to-cyan-950/30 p-8 border-b border-white/50 dark:border-slate-800 flex items-center gap-5 relative overflow-hidden ${
            isAr ? "text-right" : "text-left"
          }`}
        >
          <div
            className={`absolute top-0 w-32 h-32 bg-emerald-400/20 rounded-full blur-[30px] ${
              isAr ? "left-0" : "right-0"
            }`}
          ></div>
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-emerald-50 dark:border-emerald-900/40 relative z-10 flex-shrink-0">
            <UserPlus className="h-7 w-7 text-emerald-500" />
          </div>
          <div className="relative z-10 w-full">
            <DialogTitle className="text-3xl font-black text-slate-800 dark:text-white tracking-tighter">
              {t("addClient")}
            </DialogTitle>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1">
              {t("clientsDesc")}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className={`p-8 space-y-5 max-h-[72vh] overflow-y-auto ${
            isAr ? "text-right" : "text-left"
          }`}
        >
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {t("lastName")}
              </label>
              <div className="relative">
                <input
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className={`w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-4 text-slate-800 dark:text-white font-bold focus:ring-2 focus:ring-emerald-500 outline-none transition-all ${
                    isAr ? "pr-12 pl-4" : "pl-12 pr-4"
                  }`}
                  placeholder="..."
                />
                <User
                  className={`absolute top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 ${
                    isAr ? "right-4" : "left-4"
                  }`}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {t("firstName")}
              </label>
              <input
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-4 text-slate-800 dark:text-white font-bold focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                placeholder="..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("phone")}
            </label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              dir="ltr"
              className={`w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-4 text-slate-800 dark:text-white font-bold focus:ring-2 focus:ring-emerald-500 outline-none transition-all ${
                isAr ? "text-right" : "text-left"
              }`}
              placeholder="+213 555 55 55 55"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {t("passport")}
              </label>
              <input
                value={passport}
                onChange={(e) => setPassport(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-4 text-slate-800 dark:text-white font-bold focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                placeholder="..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {t("source")}
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-4 text-slate-800 dark:text-white font-bold focus:ring-2 focus:ring-emerald-500 outline-none transition-all cursor-pointer"
              >
                <option value="AGENCE">Agence (Sur place)</option>
                <option value="FACEBOOK">Facebook</option>
                <option value="INSTAGRAM">Instagram</option>
                <option value="TIKTOK">TikTok</option>
                <option value="TELEPHONE">Téléphone</option>
              </select>
            </div>
          </div>

          {/* ASSOCIER UN VOYAGE (OPTIONNEL) */}
          {offers.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <PlaneTakeoff className="w-3.5 h-3.5 text-amber-500" />
                {isAr
                  ? "ربط برحلة مباشرة (اختياري)"
                  : "Associer à un voyage / dossier (optionnel)"}
              </label>
              <select
                value={offerId}
                onChange={(e) => setOfferId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-4 text-slate-800 dark:text-white font-bold focus:ring-2 focus:ring-emerald-500 outline-none transition-all cursor-pointer"
              >
                <option value="">
                  {isAr
                    ? "بدون حجز رحلة الآن (حفظ الزبون فقط)"
                    : "Sans réservation voyage pour l'instant (client seul)"}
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

          <Button
            type="submit"
            disabled={submitting}
            className="w-full bg-slate-900 dark:bg-emerald-500 hover:bg-slate-800 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-black h-14 rounded-2xl text-lg mt-6 shadow-lg transition-all flex justify-center items-center gap-2"
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            <span>
              {submitting
                ? isAr
                  ? "جاري الحفظ..."
                  : "Enregistrement..."
                : t("addClient")}
            </span>
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
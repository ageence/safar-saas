"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { ChevronDown, Search, Globe2, Check } from "lucide-react";
import { WORLD_COUNTRIES, getCountryName } from "@/lib/countries";

export function CountrySelect({
  name = "country",
  value,
  onChange,
  required = false,
  lang = "fr",
  placeholder,
  variant = "light",
}: {
  name?: string;
  value: string;
  onChange: (countryName: string) => void;
  required?: boolean;
  lang?: "fr" | "ar" | "en";
  placeholder?: string;
  variant?: "light" | "default";
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const isAr = lang === "ar";

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const sortedCountries = useMemo(() => {
    return [...WORLD_COUNTRIES].sort((a, b) =>
      getCountryName(a, lang).localeCompare(getCountryName(b, lang))
    );
  }, [lang]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedCountries;
    return sortedCountries.filter(
      (c) =>
        c.fr.toLowerCase().includes(q) ||
        c.en.toLowerCase().includes(q) ||
        c.ar.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [sortedCountries, search]);

  const defaultPlaceholder =
    placeholder ||
    (isAr
      ? "اختر بلد الوجهة من كل دول العالم..."
      : lang === "en"
      ? "Select destination country..."
      : "Sélectionner le pays de destination...");

  const searchPlaceholder = isAr
    ? "ابحث عن أي بلد في العالم..."
    : lang === "en"
    ? "Search any country in the world..."
    : "Rechercher n'importe quel pays...";

  const triggerCls =
    variant === "light"
      ? "bg-slate-50 border-2 border-slate-200 hover:border-indigo-400 focus:border-indigo-500 text-slate-800"
      : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white";

  const menuCls =
    variant === "light"
      ? "bg-white border-slate-200 text-slate-800"
      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white";

  return (
    <div ref={wrapperRef} className="relative w-full" dir={isAr ? "rtl" : "ltr"}>
      {/* Champ caché pour FormData + validation HTML5 */}
      <input
        type="text"
        name={name}
        value={value}
        required={required}
        onChange={() => {}}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full rounded-2xl px-4 py-4 sm:py-5 font-bold text-sm sm:text-base flex items-center justify-between gap-3 transition-all outline-none shadow-inner ${triggerCls}`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Globe2 className="w-5 h-5 text-indigo-500 flex-shrink-0" />
          <span
            className={`truncate ${
              value ? "" : "text-slate-400 font-medium"
            }`}
          >
            {value || defaultPlaceholder}
          </span>
        </span>
        <ChevronDown
          className={`w-5 h-5 text-slate-400 flex-shrink-0 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute start-0 end-0 mt-2 z-[100] rounded-2xl border shadow-2xl overflow-hidden ${menuCls}`}
        >
          <div className="p-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
            <Search className="w-4 h-4 text-indigo-500 flex-shrink-0" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm font-bold outline-none"
            />
          </div>

          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
            {filtered.length === 0 ? (
              <p className="p-4 text-center text-xs font-bold text-slate-400">
                {isAr
                  ? "لا يوجد بلد مطابق"
                  : lang === "en"
                  ? "No country found"
                  : "Aucun pays trouvé"}
              </p>
            ) : (
              filtered.map((c) => {
                const label = getCountryName(c, lang);
                const selected = value === label || value === c.fr;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      onChange(label);
                      setOpen(false);
                      setSearch("");
                    }}
                    className={`w-full px-4 py-3 text-start text-sm flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? "bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-black"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800 font-bold"
                    }`}
                  >
                    <span className="truncate">{label}</span>
                    {selected && (
                      <Check className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
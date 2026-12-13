"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { ChevronDown, Search } from "lucide-react";
import {
  WORLD_COUNTRIES,
  POPULAR_DIAL_CODES,
  COUNTRIES_BY_DIAL_LENGTH,
  getCountryName,
  type WorldCountry,
} from "@/lib/countries";

function parsePhoneValue(raw: string): { country: WorldCountry; local: string } {
  const defaultCountry = WORLD_COUNTRIES[0]; // DZ (+213)
  const trimmed = String(raw || "").trim();
  if (!trimmed) return { country: defaultCountry, local: "" };

  let normalized = trimmed.replace(/[\s()-]+/g, "");
  if (normalized.startsWith("00")) {
    normalized = `+${normalized.slice(2)}`;
  }

  if (normalized.startsWith("+")) {
    const matched = COUNTRIES_BY_DIAL_LENGTH.find((c) =>
      normalized.startsWith(c.dial)
    );
    if (matched) {
      return {
        country: matched,
        local: normalized.slice(matched.dial.length),
      };
    }
  }

  // Numéro algérien local existant (ex: 0550123456) -> +213 + 550123456
  if (/^0[567]\d{8}$/.test(normalized) || /^0\d{8,9}$/.test(normalized)) {
    return { country: defaultCountry, local: normalized.slice(1) };
  }

  return { country: defaultCountry, local: trimmed };
}

function buildCombinedPhone(dial: string, localRaw: string): string {
  const digits = localRaw.replace(/[^\d]/g, "");
  if (!digits) return "";
  // Supprime un éventuel 0 en début de numéro local (ex: 0550 -> 550) sauf Italie (+39)
  const cleaned =
    dial !== "+39" && digits.startsWith("0") && digits.length >= 8
      ? digits.slice(1)
      : digits;
  return `${dial}${cleaned}`;
}

export function PhoneInput({
  name,
  value,
  defaultValue,
  onChange,
  required = false,
  placeholder = "550 12 34 56",
  lang = "fr",
  variant = "default",
  className = "",
}: {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (fullPhone: string) => void;
  required?: boolean;
  placeholder?: string;
  lang?: "fr" | "ar" | "en";
  variant?: "default" | "light" | "dark";
  className?: string;
}) {
  const initial = parsePhoneValue(value ?? defaultValue ?? "");
  const [selectedCountry, setSelectedCountry] = useState<WorldCountry>(
    initial.country
  );
  const [localNumber, setLocalNumber] = useState<string>(initial.local);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const lastEmittedRef = useRef<string>(value ?? defaultValue ?? "");

  // Synchronise quand une valeur contrôlée change depuis l'extérieur (ex: sélection d'un client)
  useEffect(() => {
    if (value === undefined) return;
    if (value === lastEmittedRef.current) return;
    const parsed = parsePhoneValue(value);
    setSelectedCountry(parsed.country);
    setLocalNumber(parsed.local);
    lastEmittedRef.current = value;
  }, [value]);

  // Ferme le menu déroulant au clic extérieur
  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const orderedCountries = useMemo(() => {
    const popularSet = new Set(POPULAR_DIAL_CODES);
    const popular = POPULAR_DIAL_CODES.map((code) =>
      WORLD_COUNTRIES.find((c) => c.code === code)
    ).filter(Boolean) as WorldCountry[];
    const others = WORLD_COUNTRIES.filter((c) => !popularSet.has(c.code)).sort(
      (a, b) => getCountryName(a, lang).localeCompare(getCountryName(b, lang))
    );
    return [...popular, ...others];
  }, [lang]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orderedCountries;
    return orderedCountries.filter(
      (c) =>
        c.dial.includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.fr.toLowerCase().includes(q) ||
        c.en.toLowerCase().includes(q) ||
        c.ar.includes(q)
    );
  }, [orderedCountries, search]);

  const emitChange = (country: WorldCountry, local: string) => {
    const full = buildCombinedPhone(country.dial, local);
    lastEmittedRef.current = full;
    onChange?.(full);
  };

  const handleLocalChange = (rawInput: string) => {
    const compact = rawInput.trim().replace(/[\s()-]+/g, "");

    // Auto-détection si l'utilisateur colle un numéro international complet (+33..., 0033...)
    if (compact.startsWith("+") || compact.startsWith("00")) {
      const parsed = parsePhoneValue(compact);
      setSelectedCountry(parsed.country);
      setLocalNumber(parsed.local);
      emitChange(parsed.country, parsed.local);
      return;
    }

    // Si l'utilisateur tape un 0 initial sur +213, on le nettoie proprement
    let nextLocal = rawInput.replace(/[^\d\s-]/g, "");
    if (
      selectedCountry.dial !== "+39" &&
      nextLocal.startsWith("0") &&
      nextLocal.replace(/\D/g, "").length >= 9
    ) {
      nextLocal = nextLocal.replace(/^0+/, "");
    }

    setLocalNumber(nextLocal);
    emitChange(selectedCountry, nextLocal);
  };

  const handlePickCountry = (c: WorldCountry) => {
    setSelectedCountry(c);
    setOpen(false);
    setSearch("");
    emitChange(c, localNumber);
  };

  const combinedValue = buildCombinedPhone(selectedCountry.dial, localNumber);

  const wrapperStyles =
    variant === "dark"
      ? "bg-slate-900/50 border border-slate-700 text-white focus-within:border-emerald-500"
      : variant === "light"
      ? "bg-slate-50 border-2 border-slate-200 text-slate-800 focus-within:border-indigo-500"
      : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus-within:border-sky-500";

  const dialBtnStyles =
    variant === "dark"
      ? "border-slate-700 bg-slate-800/70 text-emerald-400 hover:bg-slate-800"
      : variant === "light"
      ? "border-slate-200 bg-white text-indigo-700 hover:bg-indigo-50"
      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800";

  const dropdownStyles =
    variant === "dark"
      ? "bg-slate-900 border-slate-700 text-white"
      : variant === "light"
      ? "bg-white border-slate-200 text-slate-800"
      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white";

  const searchPlaceholder =
    lang === "ar"
      ? "ابحث عن بلد أو رمز (+213، فرنسا...)"
      : lang === "en"
      ? "Search country or code (+213, France...)"
      : "Rechercher pays ou indicatif (+213, France...)";

  return (
    <div ref={containerRef} className="relative w-full" dir="ltr">
      {name && <input type="hidden" name={name} value={combinedValue} />}

      <div
        className={`flex items-stretch rounded-2xl overflow-hidden transition-all ${wrapperStyles} ${className}`}
      >
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={`px-3 sm:px-3.5 border-r flex items-center gap-1.5 font-mono font-black text-xs sm:text-sm flex-shrink-0 transition-colors ${dialBtnStyles}`}
          title={getCountryName(selectedCountry, lang)}
        >
          <span className="text-[11px] font-black opacity-75">
            {selectedCountry.code}
          </span>
          <span>{selectedCountry.dial}</span>
          <ChevronDown className="w-3.5 h-3.5 opacity-70" />
        </button>

        <input
          type="tel"
          required={required}
          value={localNumber}
          onChange={(e) => handleLocalChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 w-full bg-transparent px-3.5 py-3 sm:py-3.5 font-bold text-sm outline-none placeholder-slate-400"
        />
      </div>

      {open && (
        <div
          className={`absolute left-0 right-0 mt-1.5 z-[100] rounded-2xl border shadow-2xl overflow-hidden ${dropdownStyles}`}
        >
          <div className="p-2 border-b border-slate-200/70 dark:border-slate-800 flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs font-bold outline-none py-1"
            />
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
            {filteredCountries.length === 0 ? (
              <p className="p-3 text-center text-xs font-bold text-slate-400">
                {lang === "ar"
                  ? "لا توجد نتائج"
                  : lang === "en"
                  ? "No country found"
                  : "Aucun pays trouvé"}
              </p>
            ) : (
              filteredCountries.map((c) => {
                const active = c.code === selectedCountry.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handlePickCountry(c)}
                    className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? "bg-sky-500/15 font-black text-sky-600 dark:text-amber-400"
                        : "hover:bg-slate-100 dark:hover:bg-slate-800 font-bold"
                    }`}
                  >
                    <span className="truncate">
                      <span className="opacity-60 font-mono mr-1.5">
                        {c.code}
                      </span>
                      {getCountryName(c, lang)}
                    </span>
                    <span className="font-mono font-black flex-shrink-0">
                      {c.dial}
                    </span>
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
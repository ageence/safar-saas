"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Calculator,
  Coins,
  Plus,
  Trash2,
  Printer,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Save,
  FolderOpen,
  Sparkles,
  PlaneTakeoff,
  Moon,
  RefreshCw,
  Target,
  Users,
} from "lucide-react";
import { INVENTRA_BRAND } from "@/lib/brand";

type CurrencyCode = "DZD" | "EUR" | "SAR" | "USD";
type CostScope = "PER_PAX" | "FIXED";

type CostItem = {
  id: string;
  label: string;
  scope: CostScope;
  currency: CurrencyCode;
  unitAmount: number;
  qty: number;
};

type ExchangeRates = Record<CurrencyCode, number>;

type SavedScenario = {
  id: string;
  savedAt: string;
  title: string;
  category: "OMRA" | "VOYAGE" | "CUSTOM";
  paxCount: number;
  sellingPrice: number;
  rates: ExchangeRates;
  costs: CostItem[];
};

type LinkedProgram = {
  id: string;
  kind: "OMRA" | "VOYAGE";
  title: string;
  subtitle: string;
  sellingPrice: number;
  bookedCount: number;
  capacity: number;
};

const DEFAULT_RATES: ExchangeRates = {
  DZD: 1,
  EUR: 260,
  SAR: 65,
  USD: 240,
};

const OMRA_TEMPLATE: CostItem[] = [
  { id: "om-1", label: "Billet d'avion Aller/Retour", scope: "PER_PAX", currency: "DZD", unitAmount: 115000, qty: 1 },
  { id: "om-2", label: "Hôtel Makkah (par nuit / pers.)", scope: "PER_PAX", currency: "SAR", unitAmount: 140, qty: 8 },
  { id: "om-3", label: "Hôtel Madinah (par nuit / pers.)", scope: "PER_PAX", currency: "SAR", unitAmount: 110, qty: 5 },
  { id: "om-4", label: "Visa Omra & Assurance", scope: "PER_PAX", currency: "SAR", unitAmount: 550, qty: 1 },
  { id: "om-5", label: "Transport Bus Arabie Saoudite (Groupe)", scope: "FIXED", currency: "SAR", unitAmount: 6500, qty: 1 },
  { id: "om-6", label: "Mourafiq / Encadrement & Frais Fixes", scope: "FIXED", currency: "DZD", unitAmount: 180000, qty: 1 },
];

const VOYAGE_TEMPLATE: CostItem[] = [
  { id: "vy-1", label: "Billet d'avion Aller/Retour", scope: "PER_PAX", currency: "DZD", unitAmount: 68000, qty: 1 },
  { id: "vy-2", label: "Hôtel (par nuit / voyageur)", scope: "PER_PAX", currency: "EUR", unitAmount: 45, qty: 7 },
  { id: "vy-3", label: "Transferts & Excursions", scope: "PER_PAX", currency: "EUR", unitAmount: 55, qty: 1 },
  { id: "vy-4", label: "Assurance voyage", scope: "PER_PAX", currency: "DZD", unitAmount: 2500, qty: 1 },
  { id: "vy-5", label: "Guide & Accompagnateur (Groupe)", scope: "FIXED", currency: "EUR", unitAmount: 600, qty: 1 },
  { id: "vy-6", label: "Sponsoring / Publicité & Frais Fixes", scope: "FIXED", currency: "DZD", unitAmount: 50000, qty: 1 },
];

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtDA(amount: number): string {
  return `${new Intl.NumberFormat("fr-DZ").format(Math.round(amount))} DA`;
}

function fmtNumber(amount: number): string {
  return new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 2 }).format(amount);
}

function printHtmlDocument(html: string) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 60000);
    }
  }, 150);
}

export function RentabiliteClient({
  agency,
  programs,
}: {
  agency: { id: string; name: string; phone: string | null; address: string };
  programs: LinkedProgram[];
}) {
  const storageKey = `safar_profitability_scenarios_${agency.id}`;

  const [title, setTitle] = useState("Simulation Omra 15 Jours");
  const [category, setCategory] = useState<"OMRA" | "VOYAGE" | "CUSTOM">("OMRA");
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [paxCount, setPaxCount] = useState(35);
  const [sellingPrice, setSellingPrice] = useState(295000);
  const [targetMarginPct, setTargetMarginPct] = useState(15);
  const [rates, setRates] = useState<ExchangeRates>(DEFAULT_RATES);
  const [costs, setCosts] = useState<CostItem[]>(OMRA_TEMPLATE);

  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [saveToast, setSaveToast] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedScenarios(parsed);
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  const persistScenarios = (next: SavedScenario[]) => {
    setSavedScenarios(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Charger un programme existant depuis la BDD
  const handleSelectProgram = (programId: string) => {
    setSelectedProgramId(programId);
    const prog = programs.find((p) => p.id === programId);
    if (!prog) return;

    setTitle(prog.title);
    setCategory(prog.kind);
    if (prog.sellingPrice > 0) setSellingPrice(prog.sellingPrice);
    setPaxCount(prog.bookedCount > 0 ? prog.bookedCount : Math.max(15, prog.capacity));
    setCosts(
      (prog.kind === "OMRA" ? OMRA_TEMPLATE : VOYAGE_TEMPLATE).map((c) => ({
        ...c,
        id: `${c.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      }))
    );
  };

  const applyTemplate = (kind: "OMRA" | "VOYAGE" | "CUSTOM") => {
    setSelectedProgramId("");
    setCategory(kind);
    if (kind === "OMRA") {
      setTitle("Simulation Omra 15 Jours");
      setPaxCount(35);
      setSellingPrice(295000);
      setCosts(OMRA_TEMPLATE.map((c, idx) => ({ ...c, id: `om-${idx}-${Date.now()}` })));
    } else if (kind === "VOYAGE") {
      setTitle("Voyage Organisé Istanbul 8 Jours");
      setPaxCount(25);
      setSellingPrice(195000);
      setCosts(VOYAGE_TEMPLATE.map((c, idx) => ({ ...c, id: `vy-${idx}-${Date.now()}` })));
    } else {
      setTitle("Nouvelle Simulation Personnalisée");
      setPaxCount(20);
      setSellingPrice(150000);
      setCosts([
        {
          id: `c-${Date.now()}`,
          label: "Prestation principale",
          scope: "PER_PAX",
          currency: "EUR",
          unitAmount: 300,
          qty: 1,
        },
      ]);
    }
  };

  const addCostLine = () => {
    setCosts((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: "",
        scope: "PER_PAX",
        currency: category === "OMRA" ? "SAR" : "EUR",
        unitAmount: 0,
        qty: 1,
      },
    ]);
  };

  const updateCostLine = (
    id: string,
    field: keyof CostItem,
    value: string | number
  ) => {
    setCosts((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]:
                field === "unitAmount" || field === "qty"
                  ? Math.max(0, Number(value) || 0)
                  : value,
            }
          : item
      )
    );
  };

  const removeCostLine = (id: string) => {
    if (costs.length <= 1) return;
    setCosts((prev) => prev.filter((item) => item.id !== id));
  };

  // MOTEUR DE CALCUL FINANCIER MULTI-DEVISES
  const calc = useMemo(() => {
    const safePax = Math.max(1, Number(paxCount) || 1);
    const safePrice = Math.max(0, Number(sellingPrice) || 0);

    let variableCostPerPaxDzd = 0;
    let totalFixedCostDzd = 0;

    const currencyExposure: Record<CurrencyCode, number> = {
      DZD: 0,
      EUR: 0,
      SAR: 0,
      USD: 0,
    };

    const enrichedLines = costs.map((item) => {
      const rate = rates[item.currency] || 1;
      const foreignPerUnit = (Number(item.unitAmount) || 0) * (Number(item.qty) || 0);
      const dzdPerUnit = foreignPerUnit * rate;
      const groupForeign =
        item.scope === "PER_PAX" ? foreignPerUnit * safePax : foreignPerUnit;
      const groupDzd = item.scope === "PER_PAX" ? dzdPerUnit * safePax : dzdPerUnit;

      if (item.scope === "PER_PAX") {
        variableCostPerPaxDzd += dzdPerUnit;
      } else {
        totalFixedCostDzd += dzdPerUnit;
      }
      currencyExposure[item.currency] += groupForeign;

      return {
        ...item,
        rate,
        foreignPerUnit,
        dzdPerUnit,
        groupForeign,
        groupDzd,
      };
    });

    const totalVariableCostDzd = variableCostPerPaxDzd * safePax;
    const totalGroupCostDzd = totalFixedCostDzd + totalVariableCostDzd;
    const costPerPaxDzd = totalGroupCostDzd / safePax;

    const totalRevenueDzd = safePrice * safePax;
    const netProfitDzd = totalRevenueDzd - totalGroupCostDzd;
    const profitPerPaxDzd = netProfitDzd / safePax;
    const marginPercent =
      totalRevenueDzd > 0 ? (netProfitDzd / totalRevenueDzd) * 100 : 0;

    // Seuil de rentabilité (Break-even)
    const contributionPerPax = safePrice - variableCostPerPaxDzd;
    const breakEvenImpossible = contributionPerPax <= 0;
    const breakEvenPax = breakEvenImpossible
      ? null
      : totalFixedCostDzd <= 0
      ? 1
      : Math.ceil(totalFixedCostDzd / contributionPerPax);

    // Prix de vente conseillé pour atteindre la marge cible
    const clampedTarget = Math.min(80, Math.max(1, targetMarginPct));
    const rawRecommendedPrice = costPerPaxDzd / (1 - clampedTarget / 100);
    const recommendedPrice = Math.ceil(rawRecommendedPrice / 500) * 500;

    // Stress-test taux de change (+5 DA et +10 DA sur toutes les devises étrangères)
    const totalForeignUnits =
      currencyExposure.EUR + currencyExposure.SAR + currencyExposure.USD;
    const profitPlus5 = netProfitDzd - totalForeignUnits * 5;
    const profitPlus10 = netProfitDzd - totalForeignUnits * 10;

    return {
      safePax,
      safePrice,
      enrichedLines,
      currencyExposure,
      variableCostPerPaxDzd,
      totalFixedCostDzd,
      totalVariableCostDzd,
      totalGroupCostDzd,
      costPerPaxDzd,
      totalRevenueDzd,
      netProfitDzd,
      profitPerPaxDzd,
      marginPercent,
      contributionPerPax,
      breakEvenImpossible,
      breakEvenPax,
      recommendedPrice,
      totalForeignUnits,
      profitPlus5,
      profitPlus10,
    };
  }, [costs, rates, paxCount, sellingPrice, targetMarginPct]);

  const handleSaveScenario = () => {
    const newEntry: SavedScenario = {
      id: `sc-${Date.now()}`,
      savedAt: new Date().toISOString(),
      title: title.trim() || "Simulation sans titre",
      category,
      paxCount: calc.safePax,
      sellingPrice: calc.safePrice,
      rates: { ...rates },
      costs: costs.map((c) => ({ ...c })),
    };
    const next = [newEntry, ...savedScenarios].slice(0, 20);
    persistScenarios(next);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2200);
  };

  const handleLoadScenario = (sc: SavedScenario) => {
    setSelectedProgramId("");
    setTitle(sc.title);
    setCategory(sc.category);
    setPaxCount(sc.paxCount);
    setSellingPrice(sc.sellingPrice);
    setRates(sc.rates);
    setCosts(sc.costs);
  };

  const handleDeleteScenario = (id: string) => {
    persistScenarios(savedScenarios.filter((s) => s.id !== id));
  };

  // EXPORT PDF A4 ISOLÉ (ZÉRO PAGE BLANCHE)
  const handlePrintReport = () => {
    const todayStr = new Date().toLocaleDateString("fr-FR");

    const rowsHtml = calc.enrichedLines
      .map(
        (line, i) => `
        <tr class="${i % 2 === 1 ? "alt" : ""}">
          <td>${escapeHtml(line.label || "Poste de coût")}</td>
          <td class="center">${line.scope === "PER_PAX" ? "Par client" : "Fixe groupe"}</td>
          <td class="center">${fmtNumber(line.qty)}</td>
          <td class="right mono">${fmtNumber(line.unitAmount)} ${escapeHtml(line.currency)}</td>
          <td class="right mono">${fmtNumber(line.groupForeign)} ${escapeHtml(line.currency)}</td>
          <td class="right bold">${escapeHtml(fmtDA(line.groupDzd))}</td>
        </tr>
      `
      )
      .join("");

    const breakEvenTxt = calc.breakEvenImpossible
      ? "Impossible (prix inférieur au coût variable)"
      : `${calc.breakEvenPax} inscrit(s) minimum`;

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Fiche Rentabilité — ${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; font-size: 11px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
    .header h1 { margin: 0; font-size: 19px; font-weight: 900; text-transform: uppercase; }
    .header h2 { margin: 0; font-size: 14px; font-weight: 900; text-transform: uppercase; color: #0369a1; }
    .muted { color: #64748b; margin: 2px 0 0 0; }
    .right { text-align: right; }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .mono { font-family: "Courier New", monospace; }
    .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
    .meta-card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; }
    .meta-label { font-size: 9px; font-weight: 800; text-transform: uppercase; color: #64748b; }
    .meta-val { font-size: 13px; font-weight: 900; margin-top: 2px; }
    .rates { background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 8px 10px; margin-bottom: 14px; font-size: 10.5px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 7px; text-align: left; }
    th { background: #e2e8f0; font-size: 9.5px; text-transform: uppercase; font-weight: 800; }
    tr.alt { background: #f8fafc; }
    .summary-box { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 10px; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; background: #f8fafc; }
    .box h3 { margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
    .row { display: flex; justify-content: space-between; margin: 4px 0; }
    .profit-pos { color: #047857; font-weight: 900; font-size: 13px; }
    .profit-neg { color: #be123c; font-weight: 900; font-size: 13px; }
    .inventra-footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #cbd5e1; text-align: center; font-size: 9px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(agency.name)}</h1>
      ${agency.address ? `<p class="muted">${escapeHtml(agency.address)}</p>` : ""}
      ${agency.phone ? `<p class="muted">Tél : ${escapeHtml(agency.phone)}</p>` : ""}
    </div>
    <div class="right">
      <h2>Étude de Rentabilité Multi-Devises</h2>
      <p class="bold" style="margin:3px 0 0 0; font-size:12px;">${escapeHtml(title)}</p>
      <p class="muted">Édité le ${escapeHtml(todayStr)}</p>
    </div>
  </div>

  <div class="rates">
    <strong>Taux de change appliqués :</strong>
    1 EUR = <strong>${rates.EUR} DA</strong> •
    1 SAR = <strong>${rates.SAR} DA</strong> •
    1 USD = <strong>${rates.USD} DA</strong>
  </div>

  <div class="meta-grid">
    <div class="meta-card">
      <div class="meta-label">Effectif Groupe</div>
      <div class="meta-val">${calc.safePax} PAX</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">Prix de Vente / Client</div>
      <div class="meta-val">${escapeHtml(fmtDA(calc.safePrice))}</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">Coût de Revient / Client</div>
      <div class="meta-val">${escapeHtml(fmtDA(calc.costPerPaxDzd))}</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">Seuil de Rentabilité</div>
      <div class="meta-val">${escapeHtml(breakEvenTxt)}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Poste de Charge</th>
        <th class="center">Type</th>
        <th class="center">Qté / Nuits</th>
        <th class="right">Coût Unitaire</th>
        <th class="right">Total Devise (Groupe)</th>
        <th class="right">Total DZD (Groupe)</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="summary-box">
    <div class="box">
      <h3>Synthèse Financière du Groupe</h3>
      <div class="row"><span>Chiffre d'affaires prévu :</span><strong>${escapeHtml(fmtDA(calc.totalRevenueDzd))}</strong></div>
      <div class="row"><span>Charges fixes groupe :</span><span>${escapeHtml(fmtDA(calc.totalFixedCostDzd))}</span></div>
      <div class="row"><span>Charges variables (${calc.safePax} PAX) :</span><span>${escapeHtml(fmtDA(calc.totalVariableCostDzd))}</span></div>
      <div class="row"><span>Coût total du groupe :</span><strong>${escapeHtml(fmtDA(calc.totalGroupCostDzd))}</strong></div>
      <div class="row" style="border-top:1px solid #cbd5e1; padding-top:6px; margin-top:6px;">
        <span><strong>Bénéfice Net Groupe :</strong></span>
        <span class="${calc.netProfitDzd >= 0 ? "profit-pos" : "profit-neg"}">${escapeHtml(fmtDA(calc.netProfitDzd))} (${calc.marginPercent.toFixed(1)}%)</span>
      </div>
      <div class="row"><span>Bénéfice net / client :</span><strong>${escapeHtml(fmtDA(calc.profitPerPaxDzd))}</strong></div>
    </div>

    <div class="box">
      <h3>Besoins en Devises &amp; Sensibilité</h3>
      <div class="row"><span>Total Euro (EUR) à prévoir :</span><strong class="mono">${fmtNumber(calc.currencyExposure.EUR)} €</strong></div>
      <div class="row"><span>Total Riyal (SAR) à prévoir :</span><strong class="mono">${fmtNumber(calc.currencyExposure.SAR)} SAR</strong></div>
      <div class="row"><span>Total Dollar (USD) à prévoir :</span><strong class="mono">${fmtNumber(calc.currencyExposure.USD)} $</strong></div>
      <div class="row" style="border-top:1px solid #cbd5e1; padding-top:6px; margin-top:6px;">
        <span>Si devises +5 DA :</span>
        <strong>${escapeHtml(fmtDA(calc.profitPlus5))}</strong>
      </div>
      <div class="row">
        <span>Si devises +10 DA :</span>
        <strong>${escapeHtml(fmtDA(calc.profitPlus10))}</strong>
      </div>
    </div>
  </div>

  <div class="inventra-footer">
    Édité via <strong>${escapeHtml(INVENTRA_BRAND.fullName)}</strong> • ${escapeHtml(INVENTRA_BRAND.phoneDisplay)} • ${escapeHtml(INVENTRA_BRAND.email)} • IG/TikTok : @${escapeHtml(INVENTRA_BRAND.instagramLabel)}
  </div>
</body>
</html>`;

    printHtmlDocument(html);
  };

  const isProfitable = calc.netProfitDzd >= 0;
  const breakEvenProgress =
    calc.breakEvenPax && calc.breakEvenPax > 0
      ? Math.min(100, Math.round((calc.safePax / calc.breakEvenPax) * 100))
      : 0;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20 font-sans">
      {/* HEADER */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 rounded-[2.5rem] p-7 md:p-10 shadow-2xl border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/25 flex-shrink-0">
            <Calculator className="w-8 h-8" />
          </div>
          <div>
            <p className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">
              Pilotage Marges • Multi-Devises
            </p>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Calculateur de Rentabilité (DZD / EUR / SAR / USD)
            </h1>
            <p className="text-slate-400 text-sm font-medium mt-1">
              Calcule ton coût de revient réel, ton seuil de rentabilité et ta marge nette avant de lancer un groupe.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={handleSaveScenario}
            className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-black text-xs inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4 text-amber-400" />
            <span>{saveToast ? "Sauvegardé !" : "Sauvegarder"}</span>
          </button>
          <button
            type="button"
            onClick={handlePrintReport}
            className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Exporter Fiche PDF</span>
          </button>
        </div>
      </div>

      {/* BARRE DE TAUX DE CHANGE + MODÈLES RAPIDES */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Taux de change */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber-500" /> Taux de Change Réels (Marché / Banque)
            </h2>
            <button
              type="button"
              onClick={() => setRates(DEFAULT_RATES)}
              className="text-xs font-bold text-slate-500 hover:text-amber-600 inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Taux par défaut
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(
              [
                { code: "EUR", label: "1 Euro (€)", badge: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" },
                { code: "SAR", label: "1 Riyal (SAR)", badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" },
                { code: "USD", label: "1 Dollar ($)", badge: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
              ] as const
            ).map((cur) => (
              <div
                key={cur.code}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-black ${cur.badge}`}>
                  {cur.label}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    value={rates[cur.code]}
                    onChange={(e) =>
                      setRates((prev) => ({
                        ...prev,
                        [cur.code]: Math.max(1, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-base font-black text-slate-900 dark:text-white outline-none focus:border-amber-400"
                  />
                  <span className="text-xs font-black text-slate-400">DA</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Charger un programme ou un modèle */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500" /> Charger un Dossier ou Modèle
          </h2>

          <div className="space-y-3">
            <select
              value={selectedProgramId}
              onChange={(e) => handleSelectProgram(e.target.value)}
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-indigo-500"
            >
              <option value="">Importer un Voyage / Programme Omra existant...</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.kind}] {p.title} — {fmtDA(p.sellingPrice)} ({p.bookedCount} inscrits)
                </option>
              ))}
            </select>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => applyTemplate("OMRA")}
                className={`p-2.5 rounded-xl text-xs font-black border inline-flex items-center justify-center gap-1.5 transition-all ${
                  category === "OMRA"
                    ? "bg-emerald-50 border-emerald-400 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Moon className="w-3.5 h-3.5" /> Modèle Omra
              </button>
              <button
                type="button"
                onClick={() => applyTemplate("VOYAGE")}
                className={`p-2.5 rounded-xl text-xs font-black border inline-flex items-center justify-center gap-1.5 transition-all ${
                  category === "VOYAGE"
                    ? "bg-sky-50 border-sky-400 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300"
                    : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <PlaneTakeoff className="w-3.5 h-3.5" /> Voyage
              </button>
              <button
                type="button"
                onClick={() => applyTemplate("CUSTOM")}
                className={`p-2.5 rounded-xl text-xs font-black border inline-flex items-center justify-center gap-1.5 transition-all ${
                  category === "CUSTOM"
                    ? "bg-amber-50 border-amber-400 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Plus className="w-3.5 h-3.5" /> Vierge
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* KPI PRINCIPAUX */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase text-slate-400">
            Coût de Revient / Client
          </p>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {fmtDA(calc.costPerPaxDzd)}
          </p>
          <p className="text-xs font-bold text-slate-500 mt-1">
            Total groupe : {fmtDA(calc.totalGroupCostDzd)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase text-slate-400">
            Chiffre d&apos;Affaires Prévu
          </p>
          <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
            {fmtDA(calc.totalRevenueDzd)}
          </p>
          <p className="text-xs font-bold text-slate-500 mt-1">
            {calc.safePax} inscrits × {fmtDA(calc.safePrice)}
          </p>
        </div>

        <div
          className={`p-5 rounded-3xl border shadow-sm ${
            isProfitable
              ? "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800"
              : "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">
              Bénéfice Net Groupe
            </p>
            {isProfitable ? (
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            ) : (
              <TrendingDown className="w-5 h-5 text-rose-600" />
            )}
          </div>
          <p
            className={`text-2xl font-black mt-1 ${
              isProfitable
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-rose-700 dark:text-rose-400"
            }`}
          >
            {fmtDA(calc.netProfitDzd)}
          </p>
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">
            Marge : <strong>{calc.marginPercent.toFixed(1)}%</strong> •{" "}
            {fmtDA(calc.profitPerPaxDzd)} / client
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-black uppercase text-slate-400">
              Seuil de Rentabilité
            </p>
            <Target className="w-5 h-5 text-amber-500" />
          </div>
          {calc.breakEvenImpossible ? (
            <>
              <p className="text-lg font-black text-rose-600 mt-1">
                Déficitaire !
              </p>
              <p className="text-[11px] font-bold text-rose-500 mt-1">
                Le prix ne couvre pas le coût variable ({fmtDA(calc.variableCostPerPaxDzd)})
              </p>
            </>
          ) : (
            <>
              <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                {calc.breakEvenPax} inscrit(s)
              </p>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    calc.safePax >= (calc.breakEvenPax || 0)
                      ? "bg-emerald-500"
                      : "bg-amber-500"
                  }`}
                  style={{ width: `${breakEvenProgress}%` }}
                />
              </div>
              <p className="text-[11px] font-bold text-slate-500 mt-1">
                {calc.safePax >= (calc.breakEvenPax || 0)
                  ? `Seuil dépassé (+${calc.safePax - (calc.breakEvenPax || 0)} clients bénéficiaires)`
                  : `Il manque ${(calc.breakEvenPax || 0) - calc.safePax} inscrit(s) pour équilibrer`}
              </p>
            </>
          )}
        </div>
      </div>

      {/* CORPS PRINCIPAL : TABLEAU DES COÛTS + PANNEAU STRATÉGIQUE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* COLONNE GAUCHE : PARAMÈTRES & POSTES DE COÛTS */}
        <div className="lg:col-span-8 space-y-6">
          {/* Paramètres du groupe */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6">
                <label className="text-xs font-black uppercase text-slate-500">
                  Nom du Voyage / Programme
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full mt-1.5 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-bold text-sm text-slate-900 dark:text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="md:col-span-3">
                <label className="text-xs font-black uppercase text-slate-500 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Nb. Voyageurs
                </label>
                <input
                  type="number"
                  min={1}
                  value={paxCount}
                  onChange={(e) => setPaxCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full mt-1.5 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-black text-sm text-slate-900 dark:text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="md:col-span-3">
                <label className="text-xs font-black uppercase text-slate-500">
                  Prix Vente (DA)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={sellingPrice}
                  onChange={(e) =>
                    setSellingPrice(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full mt-1.5 px-4 py-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 font-black text-sm text-indigo-700 dark:text-indigo-300 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Tableau des charges */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  Détail des Charges (Fixes &amp; Par Voyageur)
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Saisis chaque coût dans sa devise d&apos;achat réelle — conversion automatique en DA.
                </p>
              </div>
              <button
                type="button"
                onClick={addCostLine}
                className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black text-xs inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
              >
                <Plus className="w-4 h-4" /> Ajouter un Coût
              </button>
            </div>

            <div className="space-y-3">
              {calc.enrichedLines.map((line) => (
                <div
                  key={line.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                    <input
                      type="text"
                      placeholder="Ex: Hôtel Makkah, Billet, Bus, Visa..."
                      value={line.label}
                      onChange={(e) => updateCostLine(line.id, "label", e.target.value)}
                      className="md:col-span-4 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-amber-400"
                    />

                    <select
                      value={line.scope}
                      onChange={(e) =>
                        updateCostLine(line.id, "scope", e.target.value as CostScope)
                      }
                      className="md:col-span-2 px-2.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
                    >
                      <option value="PER_PAX">Par client</option>
                      <option value="FIXED">Fixe groupe</option>
                    </select>

                    <div className="md:col-span-2 flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        value={line.unitAmount}
                        onChange={(e) =>
                          updateCostLine(line.id, "unitAmount", e.target.value)
                        }
                        placeholder="Montant"
                        className="w-full px-2.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black text-right text-slate-900 dark:text-white outline-none focus:border-amber-400"
                      />
                    </div>

                    <select
                      value={line.currency}
                      onChange={(e) =>
                        updateCostLine(
                          line.id,
                          "currency",
                          e.target.value as CurrencyCode
                        )
                      }
                      className="md:col-span-2 px-2.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 outline-none"
                    >
                      <option value="DZD">DZD (DA)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="SAR">SAR (ر.س)</option>
                      <option value="USD">USD ($)</option>
                    </select>

                    <div className="md:col-span-1">
                      <input
                        type="number"
                        min={1}
                        value={line.qty}
                        onChange={(e) => updateCostLine(line.id, "qty", e.target.value)}
                        title="Quantité / Nombre de nuits"
                        className="w-full px-2 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black text-center text-slate-900 dark:text-white outline-none"
                      />
                    </div>

                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeCostLine(line.id)}
                        disabled={costs.length <= 1}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-500 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                    <span>
                      {line.scope === "PER_PAX" ? "Coût / client" : "Coût fixe"} :{" "}
                      <strong className="text-slate-700 dark:text-slate-200">
                        {fmtNumber(line.foreignPerUnit)} {line.currency}
                      </strong>{" "}
                      ({fmtDA(line.dzdPerUnit)})
                    </span>
                    <span>
                      Total groupe ({calc.safePax} PAX) :{" "}
                      <strong className="text-slate-900 dark:text-amber-400">
                        {fmtDA(line.groupDzd)}
                      </strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* COLONNE DROITE : PRIX CONSEILLÉ, DEVISES & STRESS-TEST */}
        <div className="lg:col-span-4 space-y-6">
          {/* Assistant Prix de Vente Conseillé */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" /> Tarif Conseillé
            </h3>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                <span>Marge nette souhaitée</span>
                <span className="font-black text-emerald-600">{targetMarginPct}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={45}
                step={1}
                value={targetMarginPct}
                onChange={(e) => setTargetMarginPct(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400">
                  Prix conseillé / client
                </p>
                <p className="text-xl font-black text-slate-900 dark:text-white">
                  {fmtDA(calc.recommendedPrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSellingPrice(calc.recommendedPrice)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition-colors"
              >
                Appliquer
              </button>
            </div>
          </div>

          {/* Besoins en Devises & Risque Change */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" /> Besoins en Devises &amp; Risque
            </h3>

            <div className="space-y-2 text-xs font-bold">
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950">
                <span className="text-slate-500">Total Euro à acheter :</span>
                <span className="font-mono font-black text-sky-600">
                  {fmtNumber(calc.currencyExposure.EUR)} €
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950">
                <span className="text-slate-500">Total Riyal à acheter :</span>
                <span className="font-mono font-black text-emerald-600">
                  {fmtNumber(calc.currencyExposure.SAR)} SAR
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950">
                <span className="text-slate-500">Total Dollar à acheter :</span>
                <span className="font-mono font-black text-amber-600">
                  {fmtNumber(calc.currencyExposure.USD)} $
                </span>
              </div>
            </div>

            {calc.totalForeignUnits > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 space-y-2">
                <p className="text-[11px] font-black uppercase text-amber-800 dark:text-amber-300">
                  Test hausse du taux de change
                </p>
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">Si devises +5 DA :</span>
                  <span
                    className={`font-black ${
                      calc.profitPlus5 >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {fmtDA(calc.profitPlus5)}
                  </span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">Si devises +10 DA :</span>
                  <span
                    className={`font-black ${
                      calc.profitPlus10 >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {fmtDA(calc.profitPlus10)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Simulations sauvegardées */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-indigo-500" /> Simulations Sauvegardées (
              {savedScenarios.length})
            </h3>

            {savedScenarios.length === 0 ? (
              <p className="text-xs font-medium text-slate-400 text-center py-4">
                Clique sur « Sauvegarder » pour archiver une étude de rentabilité.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {savedScenarios.map((sc) => (
                  <div
                    key={sc.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadScenario(sc)}
                      className="text-left min-w-0 flex-1 group"
                    >
                      <p className="text-xs font-black text-slate-800 dark:text-white truncate group-hover:text-indigo-600">
                        {sc.title}
                      </p>
                      <p className="text-[11px] font-bold text-slate-400">
                        {sc.paxCount} PAX • {fmtDA(sc.sellingPrice)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteScenario(sc.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
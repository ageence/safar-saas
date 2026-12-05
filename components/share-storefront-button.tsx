"use client";

import { useState } from "react";
import { Globe, Check, Copy, ExternalLink } from "lucide-react";

export function ShareStorefrontButton({ agencyId }: { agencyId?: string | null }) {
  const [copied, setCopied] = useState(false);

  if (!agencyId) return null;

  const path = `/agence/${agencyId}`;

  const handleCopy = async () => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.open(path, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="w-full rounded-2xl border border-emerald-200/90 dark:border-emerald-500/30 bg-gradient-to-r from-emerald-50 via-white to-cyan-50/50 dark:from-[#0a1628] dark:via-[#0b1c2c] dark:to-emerald-950/30 p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <a
          href={path}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 min-w-0 group"
          title="Ouvrir mon Site Vitrine public"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-sm flex-shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="flex items-center gap-1 text-xs font-black text-slate-800 dark:text-emerald-400 truncate group-hover:underline">
              Mon Site Vitrine
              <ExternalLink className="w-3 h-3 flex-shrink-0" />
            </span>
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              Lien bio Instagram / TikTok
            </p>
          </div>
        </a>

        <button
          type="button"
          onClick={handleCopy}
          title="Copier le lien de ma vitrine"
          className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-200 hover:border-emerald-400 hover:text-emerald-600 transition-colors flex-shrink-0"
        >
          {copied ? (
            <Check className="w-4 h-4 text-emerald-500" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
}
// @ts-nocheck
"use client";

import { useRef, useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import {
  Sparkles,
  BrainCircuit,
  TrendingUp,
  Clock,
  AlertTriangle,
  Zap,
  CreditCard,
  Users,
  PieChart,
  Send,
  Bot,
  User,
  Mic,
  Trash2,
  Copy,
} from "lucide-react";

const getIcon = (type: string) => {
  switch (type) {
    case "SUCCESS":
      return <TrendingUp className="w-6 h-6" />;
    case "WARNING":
      return <Clock className="w-6 h-6" />;
    case "ALERT":
      return <AlertTriangle className="w-6 h-6" />;
    case "ACTION":
      return <Zap className="w-6 h-6" />;
    case "DEBT":
      return <CreditCard className="w-6 h-6" />;
    case "VIP":
      return <Users className="w-6 h-6" />;
    case "INFO":
    default:
      return <BrainCircuit className="w-6 h-6" />;
  }
};

const formatSafeText = (text: string) => {
  if (!text) return { __html: "" };
  const html = text.replace(
    /\*\*(.*?)\*\*/g,
    '<strong class="font-extrabold text-indigo-700 dark:text-indigo-400 tracking-tight">$1</strong>'
  );
  return { __html: html };
};

const TypewriterText = ({ text }: { text: string }) => {
  const [displayed, setDisplayed] = useState("");
  useEffect(() => {
    let i = 0;
    setDisplayed("");
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, i + 1));
      i++;
      if (i >= text.length) clearInterval(interval);
    }, 15);
    return () => clearInterval(interval);
  }, [text]);

  return (
    <div
      dangerouslySetInnerHTML={formatSafeText(displayed)}
      className="leading-8 whitespace-pre-wrap"
    />
  );
};

export function SafarAIClient({
  insights = [],
  offers = [],
  metrics = {},
  chatStorageKey,
}: {
  insights?: any[];
  offers?: any[];
  metrics?: any;
  chatStorageKey?: string;
}) {
  const { t, tr, lang, dir } = useLanguage();
  const isAr = lang === "ar";
  const currency = isAr ? "دج" : "DA";
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const storageKey = chatStorageKey || "safar_ai_history_default";

  const buildGreeting = () => ({
    role: "assistant",
    content:
      t("aiHello") ||
      tr(
        "Bonjour ! Je suis Safar AI. Mes systèmes sont en ligne. Que voulez-vous savoir ?",
        "مرحباً! أنا ذكاء سفر. الأنظمة متصلة الآن. كيف يمكنني مساعدتك اليوم؟",
        "Hello! I am Safar AI. All systems are online. How can I help you today?"
      ),
    isNew: false,
  });

  const [messages, setMessages] = useState([buildGreeting()]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  useEffect(() => {
    setLoadedKey(null);
    const savedChat = localStorage.getItem(storageKey);
    if (savedChat) {
      try {
        const parsedHistory = JSON.parse(savedChat).map((msg: any) => ({
          ...msg,
          isNew: false,
        }));
        setMessages(
          parsedHistory.length > 0 ? parsedHistory : [buildGreeting()]
        );
      } catch (e) {
        console.error("Erreur historique", e);
        setMessages([buildGreeting()]);
      }
    } else {
      setMessages([buildGreeting()]);
    }
    setErrorMsg(null);
    setLoadedKey(storageKey);
  }, [storageKey]);

  // Met à jour le message d'accueil si aucune conversation n'a encore commencé
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].role === "assistant") {
        return [buildGreeting()];
      }
      return prev;
    });
  }, [lang]);

  useEffect(() => {
    if (loadedKey === storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    }
  }, [messages, loadedKey, storageKey]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, errorMsg]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    setErrorMsg(null);
    setInputValue("");
    setIsLoading(true);

    const messagesToSend = [
      ...messages.map((m) => ({ ...m, isNew: false })),
      { role: "user", content: text, isNew: false },
    ];
    setMessages(messagesToSend);

    const shortTermMemoryAPI = messagesToSend
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: shortTermMemoryAPI }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(
          errText ||
            tr("Erreur de connexion.", "خطأ في الاتصال.", "Connection error.")
        );
      }

      const data = await response.json();

      setMessages((prev) => [
        ...prev.map((m) => ({ ...m, isNew: false })),
        { role: "assistant", content: data.text, isNew: true },
      ]);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const clearChat = () => {
    setMessages([buildGreeting()]);
    setErrorMsg(null);
    localStorage.removeItem(storageKey);
  };

  return (
    <div
      dir={dir}
      className={`space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 w-full pb-10 ${
        isAr ? "text-right" : "text-left"
      }`}
    >
      <div className="relative p-10 md:p-12 rounded-[2.5rem] overflow-hidden bg-slate-950 border border-slate-800 shadow-xl group">
        <div
          className={`absolute -top-40 w-96 h-96 bg-indigo-600 rounded-full blur-[100px] opacity-40 animate-pulse ${
            isAr ? "-left-40" : "-right-40"
          }`}
        ></div>
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
          <div className="p-5 bg-gradient-to-br from-indigo-500 to-cyan-500 rounded-3xl shadow-lg text-white">
            <Sparkles className="h-10 w-10 animate-pulse" />
          </div>
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight flex items-center gap-4">
              {tr("Safar AI Copilot", "مساعد ذكاء سفر", "Safar AI Copilot")}
            </h1>
            <p className="text-slate-300 font-medium mt-2 text-lg">
              {tr(
                "Votre assistant intelligent avec analyse en temps réel.",
                "مساعدك الذكي مع تحليل فوري لبيانات وكالتك.",
                "Your intelligent assistant with real-time agency analytics."
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LE CHAT IA */}
        <div className="lg:col-span-8 glass-promax dark:bg-[#040b16] dark:border-[#0a1628] rounded-[2.5rem] flex flex-col h-[750px] shadow-2xl overflow-hidden">
          <div className="p-6 bg-white/50 dark:bg-[#0a1120]/50 border-b border-slate-100 dark:border-[#172542] flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center relative">
                <Bot className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                <div className="absolute -bottom-1 -end-1 w-4 h-4 bg-emerald-500 border-[3px] border-white rounded-full"></div>
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-800 dark:text-white leading-tight">
                  {t("safarAI")}
                </h3>
                <p className="text-xs font-bold text-emerald-600 animate-pulse">
                  {tr("En ligne", "متصل الآن", "Online")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearChat}
              title={tr("Effacer l'historique", "مسح المحادثة", "Clear history")}
              className="p-3 bg-slate-100 dark:bg-[#172542] text-slate-500 rounded-xl hover:text-rose-500 transition-colors"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>

          <div
            className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar"
            dir={dir}
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-4 ${
                  msg.role === "user" ? (isAr ? "flex-row-reverse" : "") : ""
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm ${
                    msg.role !== "user"
                      ? "bg-gradient-to-br from-indigo-500 to-purple-600 text-white"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-600"
                  }`}
                >
                  {msg.role !== "user" ? (
                    <Bot className="w-5 h-5" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </div>

                <div
                  className={`group relative p-5 rounded-3xl max-w-[90%] text-[15.5px] leading-8 font-medium tracking-wide ${
                    msg.role === "user"
                      ? "bg-indigo-600 text-white shadow-md rounded-tr-none"
                      : "bg-white dark:bg-[#0a1120] text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-[#172542] rounded-tl-none shadow-sm"
                  }`}
                >
                  {msg.role === "user" || !msg.isNew ? (
                    <div
                      dangerouslySetInnerHTML={formatSafeText(msg.content)}
                      className="leading-8 whitespace-pre-wrap"
                    />
                  ) : (
                    <TypewriterText text={msg.content} />
                  )}

                  {msg.role !== "user" && (
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(msg.content)}
                      title={tr("Copier", "نسخ", "Copy")}
                      className={`absolute top-2 p-2 text-slate-400 hover:text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity ${
                        isAr ? "-left-12" : "-right-12"
                      }`}
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {errorMsg && (
              <div className="p-5 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 rounded-2xl font-bold border border-rose-200">
                🚨 {tr("Erreur Système", "خطأ في النظام", "System Error")} :{" "}
                {errorMsg}
              </div>
            )}

            {isLoading && (
              <div className="flex gap-4 animate-in fade-in duration-300">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-sm">
                  <Sparkles className="w-5 h-5 animate-spin-slow" />
                </div>
                <div className="px-5 py-4 rounded-3xl bg-white dark:bg-[#0a1120] border border-slate-100 dark:border-[#172542] rounded-tl-none text-slate-500 font-medium">
                  {tr("Analyse en cours...", "جاري التحليل...", "Analyzing...")}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="px-6 pb-4 pt-2 flex flex-wrap gap-2 border-t border-slate-100 dark:border-[#172542] bg-white/30 dark:bg-[#040b16]/30">
            <button
              type="button"
              onClick={() =>
                sendMessage(
                  tr(
                    "📊 Fais-moi un rapport financier détaillé de mon agence.",
                    "📊 قدم لي تقريراً مالياً مفصلاً عن وكالتي.",
                    "📊 Give me a detailed financial report for my agency."
                  )
                )
              }
              disabled={isLoading}
              className="text-xs font-bold bg-white dark:bg-[#13213c] hover:bg-indigo-50 border border-slate-200 dark:border-[#1e335b] text-slate-700 dark:text-slate-300 px-4 py-2 rounded-full shadow-sm"
            >
              📊 {tr("Rapport Financier", "تقرير مالي", "Financial Report")}
            </button>
            <button
              type="button"
              onClick={() =>
                sendMessage(
                  tr(
                    "💬 Génère un message WhatsApp pro pour relancer les impayés.",
                    "💬 أكتب رسالة واتساب احترافية لتحصيل الديون والمستحقات.",
                    "💬 Write a professional WhatsApp message to follow up on unpaid balances."
                  )
                )
              }
              disabled={isLoading}
              className="text-xs font-bold bg-white dark:bg-[#13213c] hover:bg-indigo-50 border border-slate-200 dark:border-[#1e335b] text-slate-700 dark:text-slate-300 px-4 py-2 rounded-full shadow-sm"
            >
              💬 {tr("Relance WhatsApp", "رسالة تحصيل واتساب", "WhatsApp Follow-up")}
            </button>
          </div>

          <div className="p-5 bg-white dark:bg-[#040b16] border-t border-slate-100 dark:border-[#172542]">
            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-3 bg-slate-50 dark:bg-[#0a1120] border border-slate-200 dark:border-[#1e335b] p-2 rounded-[1.25rem] shadow-inner"
              dir={dir}
            >
              <button
                type="button"
                className="p-3 text-slate-400 hover:text-indigo-600 transition-colors"
              >
                <Mic className="w-6 h-6" />
              </button>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isLoading}
                placeholder={tr(
                  "Discutez avec l'IA...",
                  "تحدث مع الذكاء الاصطناعي...",
                  "Chat with Safar AI..."
                )}
                className="flex-1 bg-transparent border-none outline-none text-slate-800 dark:text-white font-medium placeholder-slate-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                className="p-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl shadow-md flex items-center justify-center"
              >
                <Send className={`w-5 h-5 ${isAr ? "rotate-180" : ""}`} />
              </button>
            </form>
          </div>
        </div>

        {/* LE PANNEAU LATÉRAL — DONNÉES RÉELLES SYNCHRONISÉES */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-promax dark:bg-[#0a1120] dark:border-[#172542] p-8 rounded-3xl">
            <h2 className="text-xl font-extrabold text-slate-800 dark:text-white flex items-center gap-3 mb-6">
              <PieChart className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />{" "}
              {tr("Données Temps Réel", "بيانات فورية", "Real-Time Data")}
            </h2>

            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-[#040b16] rounded-2xl border border-slate-100 dark:border-[#172542] flex justify-between items-center">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {tr("Revenus Encaissés", "المداخيل المحصّلة", "Collected Revenue")}
                </span>
                <span className="font-black text-indigo-600 dark:text-indigo-400">
                  {new Intl.NumberFormat("fr-DZ").format(
                    metrics?.totalCollected || 0
                  )}{" "}
                  {currency}
                </span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-[#040b16] rounded-2xl border border-slate-100 dark:border-[#172542] flex justify-between items-center">
                <div>
                  <span className="font-bold text-slate-700 dark:text-slate-300 block">
                    {tr("Dettes Clients", "ديون الزبائن", "Client Debts")}
                  </span>
                  {metrics?.unpaidItemsCount > 0 && (
                    <span className="text-[11px] font-bold text-slate-400">
                      {metrics.unpaidItemsCount}{" "}
                      {tr("dossier(s) en attente", "ملف قيد الانتظار", "pending file(s)")}
                    </span>
                  )}
                </div>
                <span className="font-black text-rose-600 dark:text-rose-400">
                  {new Intl.NumberFormat("fr-DZ").format(
                    metrics?.unpaidDebt || 0
                  )}{" "}
                  {currency}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="p-4 bg-slate-50 dark:bg-[#040b16] rounded-2xl border border-slate-100 dark:border-[#172542] text-center shadow-sm">
                  <div className="text-xs font-bold text-slate-500 mb-1">
                    {tr("Taux Visas", "نجاح التأشيرات", "Visa Rate")}
                  </div>
                  <div className="text-2xl font-black text-emerald-600">
                    {metrics?.closedVisas > 0
                      ? `${metrics.visaSuccessRate}%`
                      : "—"}
                  </div>
                  <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                    {metrics?.closedVisas > 0
                      ? `${metrics.approvedVisas}/${metrics.closedVisas} ${tr(
                          "clôturés",
                          "مغلق",
                          "closed"
                        )}`
                      : tr("Aucun clôturé", "لا يوجد مغلق", "None closed")}
                  </div>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-[#040b16] rounded-2xl border border-slate-100 dark:border-[#172542] text-center shadow-sm">
                  <div className="text-xs font-bold text-slate-500 mb-1">
                    {tr("Clients Fidèles", "زبائن أوفياء", "Loyal Clients")}
                  </div>
                  <div className="text-2xl font-black text-purple-600">
                    {metrics?.returningClients || 0}
                  </div>
                  <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                    {tr("2+ dossiers", "ملفان أو أكثر", "2+ files")}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-[#040b16] rounded-2xl border border-slate-100 dark:border-[#172542] text-center shadow-sm">
                  <div className="text-xs font-bold text-slate-500 mb-1">
                    {tr("Total Clients", "إجمالي الزبائن", "Total Clients")}
                  </div>
                  <div className="text-xl font-black text-slate-700 dark:text-slate-300">
                    {metrics?.clientsCount || 0}
                  </div>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-[#040b16] rounded-2xl border border-slate-100 dark:border-[#172542] text-center shadow-sm">
                  <div className="text-xs font-bold text-slate-500 mb-1">
                    {tr("Dossiers Visas", "ملفات التأشيرات", "Visa Files")}
                  </div>
                  <div className="text-xl font-black text-slate-700 dark:text-slate-300">
                    {metrics?.visasCount || 0}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {insights && insights.length > 0 && (
            <div className="glass-promax dark:bg-[#0a1120] dark:border-[#172542] p-8 rounded-3xl">
              <h2 className="text-xl font-extrabold text-slate-800 dark:text-white flex items-center gap-3 mb-6">
                <BrainCircuit className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />{" "}
                {tr("Analyse IA", "تحليل الذكاء الاصطناعي", "AI Insights")}
              </h2>
              <div className="space-y-3">
                {insights.map((insight: any, i: number) => (
                  <div
                    key={i}
                    className={`p-4 rounded-2xl border ${insight.bg} dark:bg-[#040b16] ${insight.color} border-current/20 flex items-start gap-3 shadow-sm`}
                  >
                    <div className="mt-0.5">{getIcon(insight.type)}</div>
                    <div>
                      <div className="font-bold text-sm uppercase tracking-wider">
                        {tr(
                          insight.titleFr || insight.titleKey,
                          insight.titleAr || insight.titleKey,
                          insight.titleEn || insight.titleKey
                        )}
                      </div>
                      <div className="text-sm font-medium mt-1 opacity-90">
                        {tr(
                          insight.textFr || insight.text,
                          insight.textAr || insight.text,
                          insight.textEn || insight.text
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
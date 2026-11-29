"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, PlaneTakeoff, Globe } from "lucide-react";
import { getUnreadNotifications, markAsRead } from "@/app/actions/notifications";
import { useLanguage } from "@/components/language-provider"; 

export function NotificationBell() {
  const { t } = useLanguage(); 
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  
  const prevCount = useRef(0);
  const isFirstLoad = useRef(true);

  // 🟢 DEMANDER LA PERMISSION AU NAVIGATEUR (STYLE WHATSAPP)
  const requestDesktopPermission = () => {
    if ("Notification" in window && Notification.permission !== "granted" && Notification.permission !== "denied") {
      Notification.requestPermission();
    }
  };

  useEffect(() => {
    // On demande la permission doucement au chargement si ce n'est pas déjà fait
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    const fetchNotifs = async () => {
      try {
        const data = await getUnreadNotifications(Date.now());
        
        if (!isFirstLoad.current && data.length > prevCount.current) {
          
          // 1. Essayer de jouer le son dans le navigateur
          const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
          audio.play().catch(() => console.log("Son navigateur bloqué"));

          // 2. 🟢 DÉCLENCHER LA NOTIFICATION BUREAU (WINDOWS / MAC)
          if ("Notification" in window && Notification.permission === "granted") {
            const latest = data[0]; // La dernière notification reçue
            
            // Crée le popup natif du PC qui passe par-dessus toutes les applications !
            const desktopNotif = new Notification(latest?.title || "Safar SaaS - Nouvelle Demande", {
              body: latest?.message || "Vous avez reçu une nouvelle notification sur la plateforme.",
              icon: "/favicon.ico", // Le petit logo de ton site
              requireInteraction: true // Garde l'alerte à l'écran jusqu'à ce que tu cliques dessus
            });

            // Si tu cliques sur le popup Windows/Mac, ça t'ouvre l'onglet du CRM
            desktopNotif.onclick = () => {
              window.focus();
              desktopNotif.close();
            };
          }
        }
        
        prevCount.current = data.length;
        isFirstLoad.current = false;
        
        setNotifications(data);
      } catch (error) {
        console.error(error);
      }
    };

    fetchNotifs();
    const interval = setInterval(fetchNotifs, 4000); 
    return () => clearInterval(interval);
  }, []);

  const handleRead = async (notif: any) => {
    await markAsRead(notif.id);
    setNotifications(notifications.filter((n) => n.id !== notif.id));
    window.location.href = notif.link || "/dashboard";
    setIsOpen(false);
  };

  const handleOpenPanel = () => {
    setIsOpen(!isOpen);
    requestDesktopPermission(); // Si l'admin n'a pas encore autorisé, on lui redemande quand il clique sur la cloche
  };

  const unreadCount = notifications.length;

  return (
 <div className="print:hidden fixed bottom-6 right-6 sm:bottom-10 sm:right-10 z-[999999]">
      
      {isOpen && (
        <div className="absolute bottom-24 right-0 w-[320px] sm:w-[400px] bg-slate-50 rounded-2xl shadow-[0_30px_100px_rgba(0,0,0,0.5)] border-4 border-slate-900 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
          <div className="bg-slate-900 p-5 flex justify-between items-center text-white">
            <h3 className="font-black text-xl">{t("yourNotifs") || "Notifications"}</h3>
            <span className="bg-rose-500 text-white text-sm font-black px-3 py-1 rounded-full shadow-lg">{unreadCount}</span>
          </div>
          
          <div className="max-h-[60vh] overflow-y-auto bg-slate-200 p-3 space-y-3">
            {unreadCount === 0 ? (
              <div className="p-10 text-center text-slate-500 font-bold bg-white rounded-xl border border-slate-300 shadow-sm">
                <Bell className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                {t("upToDate") || "À jour"}
              </div>
            ) : (
              notifications.map((notif) => (
                <div key={notif.id} onClick={() => handleRead(notif)} className="flex items-start gap-4 p-5 bg-white border-2 border-slate-200 rounded-xl hover:border-indigo-600 hover:shadow-lg cursor-pointer transition-all active:scale-95">
                  <div className={`p-3 rounded-full flex-shrink-0 shadow-md ${notif.type === "VISA" ? "bg-indigo-600 text-white" : "bg-orange-500 text-white"}`}>
                    {notif.type === "VISA" ? <Globe className="w-6 h-6" /> : <PlaneTakeoff className="w-6 h-6" />}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-black text-slate-900 text-[15px] leading-tight mb-1">{notif.title}</h4>
                    <p className="text-slate-600 font-bold text-sm leading-relaxed">{notif.message}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* BOUTON DE LA CLOCHE */}
      <button onClick={handleOpenPanel} className="relative p-5 bg-slate-900 hover:bg-indigo-600 text-white rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.4)] transition-all hover:scale-110 border-4 border-white active:scale-95">
        <Bell className="w-8 h-8" />
        {unreadCount > 0 && (
          <span className="absolute -top-3 -right-3 w-8 h-8 bg-rose-500 text-white text-sm font-black rounded-full flex items-center justify-center border-4 border-white shadow-xl animate-bounce">{unreadCount}</span>
        )}
      </button>
    </div>
  );
}
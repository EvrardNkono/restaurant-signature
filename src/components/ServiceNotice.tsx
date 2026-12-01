import { useEffect, useState } from "react";
import axios from "axios";
import "./ServiceNotice.css";

/**
 * Message d'information (excuses, fermeture exceptionnelle, etc.).
 * Le texte et l'activation se règlent dans l'administration : « Vitrine → Message d'information ».
 * Si le message est désactivé ou vide, rien n'est affiché.
 */
const isLocal = window.location.hostname === "localhost";
export const NOTICE_API_URL = isLocal
  ? "http://localhost:5000/api/notice"
  : "https://signature-backend-alpha.vercel.app/api/notice";

interface Notice {
  active: boolean;
  title: string;
  message: string;
}

// Petite empreinte du texte : si l'admin change le message, il réapparaît même chez ceux qui l'avaient fermé
const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return String(h);
};

export default function ServiceNotice() {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await axios.get(NOTICE_API_URL);
        const n: Notice | undefined = res.data?.data ?? res.data;
        if (cancelled || !n || !n.active || !n.message?.trim()) return;
        try {
          if (sessionStorage.getItem("service_notice_closed_" + hash(n.title + n.message))) return;
        } catch {
          /* stockage indisponible : on affiche quand même */
        }
        setNotice(n);
      } catch {
        /* pas de message, ou serveur injoignable : on n'affiche rien */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const close = () => {
    if (notice) {
      try {
        sessionStorage.setItem("service_notice_closed_" + hash(notice.title + notice.message), "1");
      } catch {
        /* ignore */
      }
    }
    setNotice(null);
  };

  if (!notice) return null;

  const paragraphs = notice.message.split(/\n+/).map((p) => p.trim()).filter(Boolean);

  return (
    <div
      className="service-notice-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-notice-title"
    >
      <div className="service-notice-card">
        <div className="service-notice-icon">🍽️</div>
        {notice.title?.trim() && <h2 id="service-notice-title">{notice.title}</h2>}
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <button type="button" className="service-notice-btn" onClick={close}>
          J’ai bien compris
        </button>
      </div>
    </div>
  );
}

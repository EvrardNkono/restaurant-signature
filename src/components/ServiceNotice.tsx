import { useEffect, useState } from "react";
import "./ServiceNotice.css";

/**
 * Message d'excuses affiché en évidence pendant une semaine.
 * Il disparaît automatiquement après END_DATE : rien à retirer à la main
 * (vous pouvez supprimer ce composant plus tard).
 */
const START_DATE = new Date("2026-11-30T00:00:00");
const END_DATE = new Date("2026-12-07T23:59:59"); // 1 semaine
const STORAGE_KEY = "service_notice_2026_11_28_closed";

export default function ServiceNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const now = new Date();
    if (now < START_DATE || now > END_DATE) return;
    try {
      if (sessionStorage.getItem(STORAGE_KEY)) return;
    } catch {
      /* stockage indisponible : on affiche quand même */
    }
    setVisible(true);
  }, []);

  const close = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  if (!visible) return null;

  return (
    <div className="service-notice-overlay" role="dialog" aria-modal="true" aria-labelledby="service-notice-title">
      <div className="service-notice-card">
        <div className="service-notice-icon">🍽️</div>
        <h2 id="service-notice-title">Toutes nos excuses</h2>
        <p className="service-notice-date">Soirée du 28 novembre 2026</p>
        <p>
          Un léger souci technique a ralenti notre service lors de la soirée du
          28 novembre 2026. Nous nous en excusons sincèrement auprès de chacun
          d’entre vous.
        </p>
        <p>
          Soyez assurés que le Restaurant Signature restera toujours un havre de
          paix pour vous, et que votre satisfaction demeure, plus que jamais,
          notre priorité.
        </p>
        <p className="service-notice-sign">Merci de votre confiance et de votre compréhension.<br />— L’équipe du Restaurant Signature</p>
        <button type="button" className="service-notice-btn" onClick={close}>
          J’ai bien compris
        </button>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import axios from "axios";
import { Save, Check, Loader2 } from "lucide-react";
import { NOTICE_API_URL } from "../../components/ServiceNotice";
import "./NoticeManager.css";

export default function NoticeManager() {
  const [active, setActive] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(NOTICE_API_URL);
        const n = res.data?.data ?? res.data;
        if (n) {
          setActive(!!n.active);
          setTitle(n.title ?? "");
          setMessage(n.message ?? "");
        }
      } catch (err) {
        console.error("Erreur chargement message:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    if (active && !message.trim()) {
      alert("Écrivez le texte du message avant de l'activer.");
      return;
    }
    setSaving(true);
    setSaved(false);
    try {
      await axios.put(NOTICE_API_URL, { active, title, message });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      console.error("Erreur sauvegarde message:", err);
      alert("Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="admin-loader"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="notice-manager">
      <header className="admin-header-gold">
        <span className="admin-badge">Communication</span>
        <h1 className="admin-title">Message d'information</h1>
        <div className="header-double-line-gold"></div>
      </header>

      <div className="notice-card">
        <label className="notice-switch">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <span className="notice-track"><span className="notice-thumb" /></span>
          <span className="notice-switch-text">
            {active ? "Message affiché aux clients" : "Message désactivé (non affiché)"}
          </span>
        </label>

        <div className="notice-field">
          <label>Titre</label>
          <input
            type="text"
            value={title}
            maxLength={80}
            placeholder="Ex. : Toutes nos excuses"
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="notice-field">
          <label>Texte du message</label>
          <textarea
            rows={8}
            value={message}
            maxLength={1200}
            placeholder="Écrivez votre message. Une ligne vide ou un retour à la ligne crée un nouveau paragraphe."
            onChange={(e) => setMessage(e.target.value)}
          />
          <small>{message.length}/1200</small>
        </div>

        <div className="notice-preview">
          <span className="notice-preview-label">Aperçu</span>
          {title.trim() && <h3>{title}</h3>}
          {message.split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
          {!title.trim() && !message.trim() && <p className="notice-empty">Rien à afficher pour l'instant.</p>}
        </div>

        <button className="notice-save" onClick={save} disabled={saving}>
          {saving ? <Loader2 size={18} className="animate-spin" /> : saved ? <Check size={18} /> : <Save size={18} />}
          {saved ? "Enregistré" : "Enregistrer"}
        </button>
      </div>
    </div>
  );
}

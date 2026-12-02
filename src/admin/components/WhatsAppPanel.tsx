import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, Trash2, Paperclip, X, UserPlus, Search, BellOff, Bell, RefreshCw, CheckCheck } from "lucide-react";
import { API, waFetch } from "./waApi";
import "./WhatsAppPanel.css";

type Contact = { _id: string; phone: string; name: string; optOut: boolean; lastStatus: string };
type Status = {
  running: boolean; total: number; done: number; sent: number; failed: number;
  invalid?: number; skipped?: number; state?: string; message?: string; resumeAt?: string | null;
  whatsapp?: boolean; blocked?: { code?: number; reason: string } | null;
  lastClose?: { code?: number; reason?: string; at?: string } | null;
};
type Limits = { hourCap: number; windowCap: number; windowHours: number; usedLastHour: number; usedInWindow: number };

// Durée approximative d'un envoi : ~35 s par message (délais, « en train d'écrire », pauses)
const estimate = (n: number) => {
  const min = Math.round((n * 35) / 60);
  return min >= 90 ? `environ ${Math.round(min / 60)} h` : `environ ${Math.max(1, min)} min`;
};

// Minuscules + sans accents, pour une recherche tolérante
const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function WhatsAppPanel() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [bulk, setBulk] = useState("");
  const [text, setText] = useState("");
  const [media, setMedia] = useState<File | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [msg, setMsg] = useState("");
  const [query, setQuery] = useState("");
  const [force, setForce] = useState(false);
  const [limits, setLimits] = useState<Limits | null>(null);
  const [conn, setConn] = useState<Status | null>(null); // état de la connexion WhatsApp
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const r = await waFetch(`${API}/contacts`);
    if (!r.ok) throw new Error("Erreur de chargement");
    setContacts(await r.json());
  };

  useEffect(() => {
    load().catch(() =>
      setMsg("Serveur WhatsApp injoignable. S'il dormait, attends une minute et recharge la page.")
    );
  }, []);

  // État de la connexion et plafonds : au chargement, puis toutes les 10 s (reprend aussi un envoi déjà en cours)
  useEffect(() => {
    let stop = false;
    const refresh = async () => {
      try {
        const [s, l] = await Promise.all([waFetch(`${API}/status`), waFetch(`${API}/limits`)]);
        if (stop) return;
        const st: Status = await s.json();
        setConn(st);
        setStatus((prev) => {
          if (st.running) return st;                       // un envoi tourne (même lancé avant le rechargement de la page)
          if (prev?.running) return st;                    // il vient de se terminer
          return prev ?? (st.total ? st : null);
        });
        if (l.ok) setLimits(await l.json());
      } catch { /* serveur endormi : le message d'erreur du chargement des contacts l'indique déjà */ }
    };
    refresh();
    const t = setInterval(refresh, 10000);
    return () => { stop = true; clearInterval(t); };
  }, []);

  // Suivi de l'envoi en cours
  useEffect(() => {
    if (!status?.running) return;
    const t = setInterval(async () => {
      const s: Status = await (await waFetch(`${API}/status`)).json();
      setStatus(s);
      setConn(s);
      if (!s.running) load();
    }, 2000);
    return () => clearInterval(t);
  }, [status?.running]);

  // Filtre par nom ou par numéro
  const q = normalize(query.trim());
  const qDigits = query.replace(/\D/g, "");

  const filtered = contacts.filter((c) => {
    if (!q) return true;
    const byName = normalize(c.name || "").includes(q);
    const byPhone = qDigits.length > 0 && c.phone.replace(/\D/g, "").includes(qDigits);
    return byName || byPhone;
  });

  // "Tout sélectionner" ne concerne que les contacts visibles
  const sendable = filtered.filter((c) => !c.optOut);
  const allSelected = sendable.length > 0 && sendable.every((c) => selected.has(c._id));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const toggleAll = () =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (allSelected) sendable.forEach((c) => n.delete(c._id));
      else sendable.forEach((c) => n.add(c._id));
      return n;
    });

  const post = async (list: { phone: string; name?: string }[]) => {
    const r = await waFetch(`${API}/contacts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contacts: list }),
    });
    const d = await r.json();
    setMsg(`${d.added} ajouté(s), ${d.ignored} ignoré(s) (doublon ou numéro invalide)`);
    load();
  };

  const addOne = async () => {
    if (!phone.trim()) return;
    await post([{ phone, name }]);
    setPhone("");
    setName("");
  };

  const importBulk = async () => {
    const list = bulk
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [p, ...rest] = l.split(/[,;\t]/);
        return { phone: p, name: rest.join(" ").trim() };
      });
    if (!list.length) return;
    await post(list);
    setBulk("");
  };

  const remove = async (id: string) => {
    await waFetch(`${API}/contacts/${id}`, { method: "DELETE" });
    setSelected((prev) => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
    load();
  };

  const toggleOptOut = async (c: Contact) => {
    await waFetch(`${API}/contacts/${c._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optOut: !c.optOut }),
    });
    setSelected((prev) => { const n = new Set(prev); n.delete(c._id); return n; });
    load();
  };

  const reconnect = async () => {
    setMsg("Reconnexion en cours…");
    const r = await waFetch(`${API}/reconnect`, { method: "POST" });
    setMsg(r.ok ? "Reconnexion demandée. Vérifie l'état dans quelques secondes." : "Reconnexion impossible.");
  };

  // La clé de liaison n'est plus dans le site : le serveur la donne uniquement à l'admin connecté
  const openLink = async () => {
    const w = window.open("", "_blank"); // ouvert tout de suite pour ne pas être bloqué par le navigateur
    try {
      const r = await waFetch(`${API}/setup-link`);
      const d = await r.json();
      if (!r.ok || !d.url) throw new Error(d.error || "Lien indisponible");
      if (w) w.location.href = d.url;
    } catch (e) {
      w?.close();
      setMsg((e as Error).message);
    }
  };

  const send = async () => {
    if (!selected.size) return setMsg("Sélectionne au moins un contact.");
    if (!text.trim() && !media) return setMsg("Écris un message ou ajoute un média.");
    const room = limits ? Math.max(0, limits.windowCap - limits.usedInWindow) : null;
    const plan = room !== null && selected.size > room
      ? `\n\nPlafond : ${limits!.windowCap} messages sur ${limits!.windowHours} h. ${room} partiront maintenant, il faudra relancer ensuite avec la même sélection (les contacts déjà servis seront ignorés).`
      : "";
    if (!confirm(`Envoyer à ${selected.size} contact(s) ? Durée ${estimate(Math.min(selected.size, room ?? selected.size))}, par petits lots espacés.${plan}`)) return;

    const fd = new FormData();
    fd.append("text", text);
    fd.append("ids", JSON.stringify([...selected]));
    if (media) fd.append("media", media);
    if (force) fd.append("force", "true");

    const r = await waFetch(`${API}/send`, { method: "POST", body: fd });
    const d = await r.json();
    if (!r.ok) return setMsg(d.error || "Erreur d'envoi");
    setMsg("");
    setStatus({ running: true, total: d.total, done: 0, sent: 0, failed: 0, skipped: d.skipped });
  };

  const pct = status?.total ? (status.done / status.total) * 100 : 0;

  return (
    <section className="wa-panel">
      <header className="wa-head">
        <span className="wa-head-icon">
          <MessageCircle size={20} aria-hidden="true" />
        </span>

        <div>
          <h1>Messages WhatsApp</h1>
          <p>Envoyer un message à plusieurs clients à la fois</p>
        </div>

        <button type="button" className="wa-btn wa-qr-btn" onClick={openLink}>
          <MessageCircle size={16} aria-hidden="true" />
          Connecter WhatsApp
        </button>
      </header>

      {msg && <p className="wa-msg" role="status">{msg}</p>}

      {conn && (
        <div className={`wa-banner ${conn.whatsapp ? "is-ok" : "is-warn"}`} role="status">
          <div>
            <strong>{conn.whatsapp ? "WhatsApp connecté" : "WhatsApp déconnecté"}</strong>
            {conn.blocked && <small>Reconnexion stoppée : {conn.blocked.reason}</small>}
            {!conn.whatsapp && !conn.blocked && conn.lastClose?.code !== undefined && (
              <small>
                Dernière coupure : code {conn.lastClose.code}
                {conn.lastClose.reason ? ` · ${conn.lastClose.reason}` : ""} (reconnexion automatique en cours)
              </small>
            )}
            {limits && (
              <small>
                Plafond : {limits.usedInWindow}/{limits.windowCap} messages sur {limits.windowHours} h
                {" · "}{limits.usedLastHour}/{limits.hourCap} sur la dernière heure
              </small>
            )}
          </div>
          {!conn.whatsapp && (
            <button type="button" className="wa-btn is-ghost" onClick={reconnect}>
              <RefreshCw size={15} aria-hidden="true" /> Reconnecter
            </button>
          )}
        </div>
      )}

      <div className="wa-card">
        <h2>Ajouter un contact</h2>
        <div className="wa-row">
          <input className="wa-input" placeholder="Numéro avec indicatif (ex. 33612345678)"
            value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Numéro de téléphone" />
          <input className="wa-input" placeholder="Nom (facultatif)"
            value={name} onChange={(e) => setName(e.target.value)} aria-label="Nom du contact" />
          <button type="button" className="wa-btn" onClick={addOne}>
            <UserPlus size={16} aria-hidden="true" /> Ajouter
          </button>
        </div>
        <details className="wa-details">
          <summary>Importer plusieurs numéros</summary>
          <textarea className="wa-input wa-textarea"
            placeholder={"Un contact par ligne :\n33612345678, Marie\n237695766808"}
            value={bulk} onChange={(e) => setBulk(e.target.value)} />
          <button type="button" className="wa-btn" onClick={importBulk}>Importer</button>
        </details>
      </div>

      <div className="wa-card">
        <div className="wa-card-top">
          <h2>
            Contacts ({filtered.length}
            {filtered.length !== contacts.length && `/${contacts.length}`})
          </h2>
          <label className="wa-check">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} /> Tout sélectionner
          </label>
        </div>

        <div className="wa-search">
          <Search size={16} aria-hidden="true" />
          <input
            className="wa-input"
            type="search"
            placeholder="Rechercher par nom ou numéro"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Rechercher un contact"
          />
        </div>

        <ul className="wa-list">
          {filtered.map((c) => (
            <li key={c._id} className={`wa-contact ${c.optOut ? "is-off" : ""}`}>
              <input type="checkbox" disabled={c.optOut} checked={selected.has(c._id)}
                onChange={() => toggle(c._id)} aria-label={`Sélectionner ${c.name || c.phone}`} />
              <span className="wa-contact-text">
                <strong>{c.name || "Sans nom"}</strong>
                <small>{c.phone}{c.optOut && " · désabonné"}</small>
              </span>
              {c.lastStatus && (
                <span className={`wa-badge ${c.lastStatus === "failed" ? "is-fail" : "is-ok"}`}>
                  {c.lastStatus === "sent" ? "envoyé" : c.lastStatus === "invalid" ? "sans WhatsApp" : "échec"}
                </span>
              )}
              <button type="button" className="wa-icon-btn is-soft" onClick={() => toggleOptOut(c)}
                title={c.optOut ? "Réabonner" : "Désabonner (ne plus envoyer)"}
                aria-label={c.optOut ? `Réabonner ${c.name || c.phone}` : `Désabonner ${c.name || c.phone}`}>
                {c.optOut ? <Bell size={16} aria-hidden="true" /> : <BellOff size={16} aria-hidden="true" />}
              </button>
              <button type="button" className="wa-icon-btn" onClick={() => remove(c._id)}
                aria-label={`Supprimer ${c.name || c.phone}`}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
          {!filtered.length && (
            <li className="wa-empty">
              {contacts.length
                ? "Aucun contact ne correspond à la recherche."
                : "Aucun contact pour le moment."}
            </li>
          )}
        </ul>
      </div>

      <div className="wa-card">
        <h2>Message</h2>
        <textarea className="wa-input wa-textarea" placeholder="Bonjour {prenom}, ..."
          value={text} onChange={(e) => setText(e.target.value)} aria-label="Texte du message" />
        <small className="wa-hint">
          {"{prenom}"} est remplacé par le nom du contact (vide s'il n'y en a pas).
        </small>

        {(text.trim() || media) && (
          <div className="wa-preview" aria-label="Aperçu du message">
            <div className="wa-bubble">
              {media && <div className="wa-bubble-media">{media.type.startsWith("video") ? "🎬" : "🖼️"} {media.name}</div>}
              {text.trim() && <p>{text.replace(/\{prenom\}/gi, "Marie")}</p>}
              <span className="wa-bubble-meta">
                {new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                <CheckCheck size={16} aria-hidden="true" />
              </span>
            </div>
          </div>
        )}

        <div className="wa-row wa-media">
          <input ref={fileRef} type="file" accept="image/*,video/*" hidden
            onChange={(e) => setMedia(e.target.files?.[0] || null)} />
          <button type="button" className="wa-btn is-ghost" onClick={() => fileRef.current?.click()}>
            <Paperclip size={16} aria-hidden="true" /> Image ou vidéo (facultatif)
          </button>
          {media && (
            <span className="wa-file">
              {media.name}
              <button type="button" className="wa-icon-btn" aria-label="Retirer le fichier"
                onClick={() => { setMedia(null); if (fileRef.current) fileRef.current.value = ""; }}>
                <X size={14} aria-hidden="true" />
              </button>
            </span>
          )}
        </div>

        <label className="wa-check wa-force">
          <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />
          Renvoyer même aux contacts qui ont déjà reçu ce message
        </label>

        <button type="button" className="wa-btn is-primary" disabled={status?.running} onClick={send}>
          <Send size={16} aria-hidden="true" /> Envoyer à {selected.size} contact(s)
        </button>
      </div>

      {status && (
        <div className="wa-card">
          <strong>{status.running ? (status.state === "waiting" ? "Envoi en pause…" : "Envoi en cours…") : status.state === "stopped" ? "Envoi arrêté" : "Envoi terminé"}</strong>
          {status.running && <button type="button" className="wa-btn is-ghost wa-cancel" onClick={async () => { await waFetch(`${API}/cancel`, { method: "POST" }); }}>Annuler</button>}
          <div className="wa-bar" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
            <div className="wa-bar-fill" style={{ width: `${pct}%` }} />
          </div>
          <small>
            {status.done}/{status.total} · {status.sent} envoyés · {status.failed} échecs
            {!!status.invalid && ` · ${status.invalid} sans WhatsApp`}
            {!!status.skipped && ` · ${status.skipped} déjà servis (ignorés)`}
          </small>
          {status.message && <small role="status" style={{ display: "block", marginTop: 6 }}>{status.message}{status.resumeAt && status.state === "waiting" ? ` · reprise vers ${new Date(status.resumeAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : ""}</small>}
          {status.blocked && (
            <small role="alert" style={{ display: "block", marginTop: 6 }}>
              Connexion stoppée : {status.blocked.reason}
            </small>
          )}
        </div>
      )}
    </section>
  );
}
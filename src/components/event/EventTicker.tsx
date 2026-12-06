import { EVENT, isEventActive } from "../../config/event";

/** Ruban doré défilant « annonce » — affiché sur l'accueil juste sous le Hero. */
export default function EventTicker() {
  if (!isEventActive()) return null;

  const item = (
    <>
      <span className="ev-ticker-script">{EVENT.title}</span>
      <span className="ev-ticker-dot" aria-hidden="true">✦</span>
      <span>{EVENT.subtitle}</span>
      <span className="ev-ticker-dot" aria-hidden="true">✦</span>
      <span>{EVENT.dateLabel}</span>
      <span className="ev-ticker-dot" aria-hidden="true">✦</span>
      <span>{EVENT.timeLabel}</span>
      <span className="ev-ticker-dot" aria-hidden="true">✦</span>
      <span>{EVENT.price} {EVENT.priceNote}</span>
      <span className="ev-ticker-dot" aria-hidden="true">✦</span>
    </>
  );

  return (
    <div className="ev-ticker" role="note" aria-label={`${EVENT.title}, ${EVENT.subtitle}, ${EVENT.dateLabel}, ${EVENT.price} ${EVENT.priceNote}`}>
      <div className="ev-ticker-track" aria-hidden="true">
        <div className="ev-ticker-group">{item}{item}</div>
        <div className="ev-ticker-group">{item}{item}</div>
      </div>
    </div>
  );
}

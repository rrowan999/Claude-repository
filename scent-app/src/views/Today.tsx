import { useMemo, useState } from "react";
import { OCCASIONS, streak, todayISO, type Occasion, type Store } from "../store";
import { rankPicks, currentSeason } from "../picker";
import { describe, type Weather } from "../weather";

interface Props {
  store: Store;
  weather: Weather | null;
  weatherErr: string;
  goTo: (t: "collection" | "chat") => void;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Today({ store, weather, weatherErr, goTo }: Props) {
  const [occasion, setOccasion] = useState<Occasion>("everyday");
  const [skip, setSkip] = useState(0);
  const picks = useMemo(
    () => rankPicks(store.fragrances, store.wears, weather, occasion),
    [store.fragrances, store.wears, weather, occasion],
  );
  const today = todayISO();
  const wornToday = store.wears.filter((w) => w.date === today);
  const byId = new Map(store.fragrances.map((f) => [f.id, f]));
  const top = picks.length ? picks[skip % picks.length] : null;
  const runners = picks.filter((p) => p !== top).slice(0, 3);
  const wx = weather ? describe(weather.code) : null;
  const s = streak(store.wears);

  const wear = (id: string) =>
    store.logWear({
      fragranceId: id,
      date: today,
      occasion,
      weather: weather ? `${Math.round(weather.tempC)}° ${wx?.label}` : undefined,
    });

  return (
    <div className="stack">
      <header className="page-head">
        <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
        <h1>
          {greeting()}
          {store.settings.name ? `, ${store.settings.name}` : ""}.
        </h1>
      </header>

      <section className="row-cards">
        <div className="mini-card">
          <span className="mini-label">Weather</span>
          {weather && wx ? (
            <>
              <span className="mini-value">
                {wx.icon} {Math.round(weather.tempC)}°
              </span>
              <span className="mini-sub">
                {wx.label} · {weather.humidity}% hum.
              </span>
            </>
          ) : (
            <span className="mini-sub">{weatherErr || "Loading…"}</span>
          )}
        </div>
        <div className="mini-card">
          <span className="mini-label">Season</span>
          <span className="mini-value cap">{currentSeason()}</span>
          <span className="mini-sub">{weather?.place ?? "—"}</span>
        </div>
        <div className="mini-card accent">
          <span className="mini-label">Streak</span>
          <span className="mini-value">{s} 🔥</span>
          <span className="mini-sub">{s === 1 ? "day" : "days"} in a row</span>
        </div>
      </section>

      <div className="chips scroll">
        {OCCASIONS.map((o) => (
          <button key={o} className={`chip ${o === occasion ? "on" : ""}`} onClick={() => { setOccasion(o); setSkip(0); }}>
            {o}
          </button>
        ))}
      </div>

      {top ? (
        <section className="hero-card">
          <p className="eyebrow light">Today's pick</p>
          <h2>{top.fragrance.name}</h2>
          <p className="brand">{top.fragrance.brand}</p>
          {top.reasons.length > 0 && (
            <ul className="reasons">
              {top.reasons.slice(0, 3).map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
          <div className="hero-actions">
            <button className="btn light" onClick={() => wear(top.fragrance.id)}>
              Wearing it
            </button>
            <button className="btn ghost-light" onClick={() => setSkip((n) => n + 1)}>
              Something else
            </button>
          </div>
        </section>
      ) : (
        <section className="empty">
          <h2>Your shelf is empty</h2>
          <p>Add the fragrances you own and you'll get a daily pick based on weather, season and occasion.</p>
          <button className="btn" onClick={() => goTo("collection")}>
            Add your first scent
          </button>
        </section>
      )}

      {runners.length > 0 && (
        <section>
          <h3 className="section-title">Also good today</h3>
          <div className="list">
            {runners.map((p) => (
              <div className="list-item" key={p.fragrance.id}>
                <div>
                  <strong>{p.fragrance.name}</strong>
                  <span className="muted"> · {p.fragrance.brand}</span>
                  <div className="muted small">{p.reasons[0] ?? p.fragrance.families.join(", ")}</div>
                </div>
                <button className="btn small outline" onClick={() => wear(p.fragrance.id)}>
                  Wear
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {wornToday.length > 0 && (
        <section>
          <h3 className="section-title">Worn today</h3>
          <div className="list">
            {wornToday.map((w) => (
              <div className="list-item" key={w.id}>
                <div>
                  <strong>{byId.get(w.fragranceId)?.name}</strong>
                  <span className="muted"> · {w.occasion}</span>
                </div>
                <button className="link" onClick={() => store.removeWear(w.id)}>
                  Undo
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <button className="ask-card" onClick={() => goTo("chat")}>
        <span>
          <strong>Not sure?</strong> Ask Ember what to wear, what to layer, or what to buy next.
        </span>
        <span className="arrow">→</span>
      </button>
    </div>
  );
}

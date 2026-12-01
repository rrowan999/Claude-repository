import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "./store";
import { getWeather, type Weather } from "./weather";
import Today from "./views/Today";
import Collection from "./views/Collection";
import Journal from "./views/Journal";
import Chat from "./views/Chat";
import SettingsView from "./views/Settings";

type Tab = "today" | "collection" | "journal" | "chat" | "settings";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "today", label: "Today", icon: "M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3 4.9 4.9M19.1 19.1l-1.4-1.4M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" },
  { id: "collection", label: "Shelf", icon: "M9 3h6v3H9zM7 6h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" },
  { id: "journal", label: "Journal", icon: "M7 3h10a2 2 0 0 1 2 2v16l-7-3-7 3V5a2 2 0 0 1 2-2Z" },
  { id: "chat", label: "Ember", icon: "M4 5h16v11H8l-4 4V5Z" },
  { id: "settings", label: "Settings", icon: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM4 12h2M18 12h2M12 4v2M12 18v2" },
];

export default function App() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>("today");
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherErr, setWeatherErr] = useState("");

  const refreshWeather = useCallback(() => {
    setWeatherErr("");
    getWeather(store.settings.city)
      .then(setWeather)
      .catch((e) =>
        setWeatherErr(
          e?.code === 1 || e?.message === "no geolocation"
            ? "Location is off — set a city in Settings for weather-aware picks."
            : e?.message?.startsWith("Couldn't find") ? e.message : "Weather unavailable right now",
        ),
      );
  }, [store.settings.city]);

  useEffect(refreshWeather, [refreshWeather]);

  // Swipe left → next tab, swipe right → previous tab.
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);
  const [dir, setDir] = useState<"left" | "right" | null>(null);

  const go = (step: 1 | -1) => {
    const i = TABS.findIndex((t) => t.id === tab) + step;
    if (i < 0 || i >= TABS.length) return;
    setDir(step === 1 ? "left" : "right");
    setTab(TABS[i].id);
    window.scrollTo({ top: 0 });
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const el = e.target as HTMLElement;
    // Don't hijack swipes on things that scroll sideways, form fields, or the edit sheet.
    if (el.closest(".chips.scroll, input, textarea, .sheet-backdrop")) {
      touch.current = null;
      return;
    }
    const p = e.touches[0];
    touch.current = { x: p.clientX, y: p.clientY, t: Date.now() };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - start.x;
    const dy = p.clientY - start.y;
    const quick = Date.now() - start.t < 600;
    if (quick && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  return (
    <div className="app">
      <main
        key={tab}
        className={`content ${dir ? `slide-${dir}` : ""}`}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {tab === "today" && <Today store={store} weather={weather} weatherErr={weatherErr} goTo={setTab} />}
        {tab === "collection" && <Collection store={store} />}
        {tab === "journal" && <Journal store={store} />}
        {tab === "chat" && <Chat store={store} weather={weather} goTo={setTab} />}
        {tab === "settings" && <SettingsView store={store} />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => { setDir(null); setTab(t.id); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={t.icon} />
            </svg>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

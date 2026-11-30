import { useEffect, useState } from "react";

export type Season = "spring" | "summer" | "fall" | "winter";
export type Occasion = "everyday" | "office" | "date" | "night out" | "formal" | "sport";
export type Family =
  | "fresh"
  | "citrus"
  | "aquatic"
  | "green"
  | "floral"
  | "fruity"
  | "aromatic"
  | "woody"
  | "spicy"
  | "amber"
  | "gourmand"
  | "leather";

export const SEASONS: Season[] = ["spring", "summer", "fall", "winter"];
export const OCCASIONS: Occasion[] = ["everyday", "office", "date", "night out", "formal", "sport"];
export const FAMILIES: Family[] = [
  "fresh", "citrus", "aquatic", "green", "floral", "fruity",
  "aromatic", "woody", "spicy", "amber", "gourmand", "leather",
];

export interface Fragrance {
  id: string;
  name: string;
  brand: string;
  families: Family[];
  notes: string;
  seasons: Season[];
  occasions: Occasion[];
  rating: number; // 0-5
  wishlist: boolean;
  addedAt: number;
}

export interface Wear {
  id: string;
  fragranceId: string;
  date: string; // YYYY-MM-DD local
  occasion?: Occasion;
  note?: string;
  weather?: string;
}

export interface Settings {
  apiKey: string;
  city: string; // manual fallback when geolocation is off
  name: string;
}

export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

const KEYS = {
  fragrances: "sillage.fragrances",
  wears: "sillage.wears",
  settings: "sillage.settings",
  chat: "sillage.chat",
} as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
}

function usePersisted<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => read(key, fallback));
  useEffect(() => write(key, value), [key, value]);
  return [value, setValue] as const;
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function todayISO(d = new Date()) {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export function useStore() {
  const [fragrances, setFragrances] = usePersisted<Fragrance[]>(KEYS.fragrances, []);
  const [wears, setWears] = usePersisted<Wear[]>(KEYS.wears, []);
  const [settings, setSettings] = usePersisted<Settings>(KEYS.settings, { apiKey: "", city: "", name: "" });
  const [chat, setChat] = usePersisted<ChatMsg[]>(KEYS.chat, []);

  return {
    fragrances,
    wears,
    settings,
    chat,
    setChat,
    setSettings,
    upsertFragrance(f: Fragrance) {
      setFragrances((list) => {
        const i = list.findIndex((x) => x.id === f.id);
        if (i === -1) return [f, ...list];
        const next = [...list];
        next[i] = f;
        return next;
      });
    },
    removeFragrance(id: string) {
      setFragrances((list) => list.filter((f) => f.id !== id));
      setWears((list) => list.filter((w) => w.fragranceId !== id));
    },
    logWear(w: Omit<Wear, "id">) {
      setWears((list) => [{ ...w, id: uid() }, ...list]);
    },
    removeWear(id: string) {
      setWears((list) => list.filter((w) => w.id !== id));
    },
    exportData() {
      return JSON.stringify({ fragrances, wears, version: 1 }, null, 2);
    },
    importData(json: string) {
      const data = JSON.parse(json);
      if (!Array.isArray(data.fragrances) || !Array.isArray(data.wears)) throw new Error("Not a Sillage backup file");
      setFragrances(data.fragrances);
      setWears(data.wears);
    },
  };
}

export type Store = ReturnType<typeof useStore>;

/** Consecutive days (ending today or yesterday) with at least one wear. */
export function streak(wears: Wear[]) {
  const days = new Set(wears.map((w) => w.date));
  const d = new Date();
  if (!days.has(todayISO(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(todayISO(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

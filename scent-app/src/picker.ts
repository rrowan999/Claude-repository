import type { Family, Fragrance, Occasion, Season, Wear } from "./store";
import { todayISO } from "./store";
import type { Weather } from "./weather";

export function currentSeason(d = new Date()): Season {
  const m = d.getMonth(); // northern hemisphere
  if (m >= 2 && m <= 4) return "spring";
  if (m >= 5 && m <= 7) return "summer";
  if (m >= 8 && m <= 10) return "fall";
  return "winter";
}

const LIGHT: Family[] = ["fresh", "citrus", "aquatic", "green", "fruity"];
const HEAVY: Family[] = ["amber", "gourmand", "spicy", "leather", "woody"];

export interface Pick {
  fragrance: Fragrance;
  score: number;
  reasons: string[];
}

/** Rank the owned collection for right now. Pure heuristic — no AI needed. */
export function rankPicks(
  fragrances: Fragrance[],
  wears: Wear[],
  weather: Weather | null,
  occasion: Occasion,
  now = new Date(),
): Pick[] {
  const season = currentSeason(now);
  const hour = now.getHours();
  const evening = hour >= 17 || hour < 5;

  const lastWorn = new Map<string, string>();
  for (const w of wears) {
    const prev = lastWorn.get(w.fragranceId);
    if (!prev || w.date > prev) lastWorn.set(w.fragranceId, w.date);
  }
  const today = todayISO(now);

  return fragrances
    .filter((f) => !f.wishlist)
    .map((f) => {
      let score = 0;
      const reasons: string[] = [];
      const light = f.families.filter((x) => LIGHT.includes(x)).length;
      const heavy = f.families.filter((x) => HEAVY.includes(x)).length;

      if (f.seasons.includes(season)) {
        score += 3;
        reasons.push(`made for ${season}`);
      } else if (f.seasons.length) score -= 1;

      if (f.occasions.includes(occasion)) {
        score += 3;
        reasons.push(`fits ${occasion}`);
      }

      if (weather) {
        const t = weather.tempC;
        if (t >= 24) {
          score += light * 1.5 - heavy * 1.5;
          if (light) reasons.push(`light enough for ${Math.round(t)}°`);
        } else if (t <= 10) {
          score += heavy * 1.5 - light;
          if (heavy) reasons.push(`warm and dense for ${Math.round(t)}°`);
        } else {
          score += 0.5 * (light + heavy);
        }
        if (weather.humidity >= 75 && heavy) {
          score -= 1; // heavy scents get cloying in humidity
        }
        if ([61, 63, 65, 80, 81, 82].includes(weather.code) && f.families.includes("woody")) {
          score += 1;
          reasons.push("woods shine in rain");
        }
      }

      if (evening && (heavy || f.occasions.includes("night out"))) {
        score += 1;
        if (!reasons.some((r) => r.includes("night"))) reasons.push("good for the evening");
      }
      if (!evening && f.occasions.includes("office") && light) score += 0.5;

      score += f.rating * 0.4;

      const lw = lastWorn.get(f.id);
      if (lw) {
        const days = (Date.parse(today) - Date.parse(lw)) / 86400000;
        if (days < 1) score -= 4;
        else if (days < 3) score -= 2;
        else if (days > 14) {
          score += 1;
          reasons.push("you haven't worn it in a while");
        }
      } else {
        score += 0.5;
        reasons.push("not worn yet");
      }

      return { fragrance: f, score, reasons };
    })
    .sort((a, b) => b.score - a.score);
}

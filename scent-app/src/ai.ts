import Anthropic from "@anthropic-ai/sdk";
import type { ChatMsg, Fragrance, Wear } from "./store";
import type { Weather } from "./weather";
import { describe } from "./weather";
import { currentSeason } from "./picker";

const MODEL = "claude-opus-5-5";

function client(apiKey: string) {
  // The key stays in this browser's localStorage and is sent only to api.anthropic.com.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

function context(fragrances: Fragrance[], wears: Wear[], weather: Weather | null) {
  const owned = fragrances.filter((f) => !f.wishlist);
  const wish = fragrances.filter((f) => f.wishlist);
  const byId = new Map(fragrances.map((f) => [f.id, f]));
  const line = (f: Fragrance) =>
    `- ${f.name} by ${f.brand}` +
    (f.families.length ? ` [${f.families.join(", ")}]` : "") +
    (f.notes ? ` notes: ${f.notes}` : "") +
    (f.rating ? ` (rated ${f.rating}/5)` : "");
  const recent = wears
    .slice(0, 14)
    .map((w) => `- ${w.date}: ${byId.get(w.fragranceId)?.name ?? "?"}${w.occasion ? ` (${w.occasion})` : ""}`);
  const now = new Date();
  const wx = weather
    ? `${Math.round(weather.tempC)}°C, ${weather.humidity}% humidity, ${describe(weather.code).label}, in ${weather.place}`
    : "unknown";

  return [
    `Today: ${now.toDateString()}, ${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}, season ${currentSeason(now)}.`,
    `Weather: ${wx}.`,
    `Collection (${owned.length}):\n${owned.map(line).join("\n") || "(empty)"}`,
    wish.length ? `Wishlist:\n${wish.map(line).join("\n")}` : "",
    `Recent wears:\n${recent.join("\n") || "(none)"}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

const SYSTEM = `You are Ember, a warm, witty fragrance expert inside a personal scent-journal app.
Help the user choose what to wear, understand notes and accords, find layering combos, and discover new scents they'd like.
Prefer recommending from their own collection when it fits; when suggesting new purchases, name real fragrances and say why they'd suit this person's taste.
Keep replies short and conversational (a few sentences or a tight list). Use plain text with light markdown (bold, bullets) only.`;

export async function streamChat(opts: {
  apiKey: string;
  history: ChatMsg[];
  fragrances: Fragrance[];
  wears: Wear[];
  weather: Weather | null;
  onText: (delta: string) => void;
  signal?: AbortSignal;
}) {
  const stream = client(opts.apiKey).messages.stream(
    {
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "low" },
      system: `${SYSTEM}\n\n<user_context>\n${context(opts.fragrances, opts.wears, opts.weather)}\n</user_context>`,
      messages: opts.history.map((m) => ({ role: m.role, content: m.content })),
    },
    { signal: opts.signal },
  );
  stream.on("text", opts.onText);
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") throw new Error("Ember couldn't answer that one.");
  return final;
}

export function friendlyError(e: unknown) {
  if (e instanceof Anthropic.AuthenticationError) return "Your API key was rejected — check it in Settings.";
  if (e instanceof Anthropic.RateLimitError) return "Rate limited. Give it a moment and try again.";
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach the AI service. Check your connection.";
  if (e instanceof Anthropic.APIError) return `AI error: ${e.message}`;
  return e instanceof Error ? e.message : String(e);
}

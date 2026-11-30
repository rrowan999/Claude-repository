// Weather via Open-Meteo (free, no API key).
export interface Weather {
  tempC: number;
  humidity: number;
  code: number;
  isDay: boolean;
  place: string;
}

const CODE_LABELS: [number[], string, string][] = [
  [[0], "Clear", "☀️"],
  [[1, 2], "Partly cloudy", "⛅"],
  [[3], "Overcast", "☁️"],
  [[45, 48], "Fog", "🌫️"],
  [[51, 53, 55, 56, 57], "Drizzle", "🌦️"],
  [[61, 63, 65, 66, 67, 80, 81, 82], "Rain", "🌧️"],
  [[71, 73, 75, 77, 85, 86], "Snow", "❄️"],
  [[95, 96, 99], "Thunderstorm", "⛈️"],
];

export function describe(code: number) {
  const hit = CODE_LABELS.find(([codes]) => codes.includes(code));
  return { label: hit?.[1] ?? "—", icon: hit?.[2] ?? "🌡️" };
}

function position(): Promise<GeolocationPosition> {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error("no geolocation"));
    navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000, maximumAge: 30 * 60 * 1000 });
  });
}

async function geocode(city: string) {
  const r = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`,
  );
  const j = await r.json();
  const hit = j.results?.[0];
  if (!hit) throw new Error(`Couldn't find “${city}”`);
  return { lat: hit.latitude as number, lon: hit.longitude as number, place: hit.name as string };
}

export async function getWeather(city: string): Promise<Weather> {
  let lat: number, lon: number, place: string;
  if (city.trim()) {
    ({ lat, lon, place } = await geocode(city.trim()));
  } else {
    const p = await position();
    lat = p.coords.latitude;
    lon = p.coords.longitude;
    place = "Your location";
  }
  const r = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,weather_code,is_day`,
  );
  const c = (await r.json()).current;
  return {
    tempC: c.temperature_2m,
    humidity: c.relative_humidity_2m,
    code: c.weather_code,
    isDay: c.is_day === 1,
    place,
  };
}

# Sillage — personal fragrance companion

A personal, minimalist fragrance app built with React + Vite. Cream & orange design, mobile-first, installable to your home screen.

## Features
- **Today**: a daily pick from your own shelf based on live weather (temperature, humidity, rain), season, time of day, occasion, your ratings and what you've worn recently. Tap "Something else" to see the next pick.
- **Shelf**: your collection and wishlist, with notes, scent families, seasons, occasions and ratings.
- **Journal**: wear log, streak, a 5-week heat map, most-worn bottles, your scent-family profile, and bottles you haven't worn yet.
- **Ember (AI chat)**: a fragrance expert that knows your shelf, recent wears and today's weather. It recommends, suggests layering and finds new scents. It runs on Claude and needs your own Anthropic API key.
- **Settings**: your name, a city for weather (otherwise it uses your location), the API key, and JSON export/import.

All data stays in your browser's localStorage. The API key is sent only to `api.anthropic.com`.

## Run it
```bash
cd scent-app
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/, which you can host anywhere (Netlify, GitHub Pages, Vercel)
```
To use it on your phone, deploy `dist/` and choose "Add to Home Screen".

Weather comes from [Open-Meteo](https://open-meteo.com) (free, no key).

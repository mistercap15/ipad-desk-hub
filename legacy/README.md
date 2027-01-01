# Dalal Street Desk

A full-screen desk for an iPad 9th generation in landscape (1080×810). It switches between a StandBy clock, a live NSE/MCX wallboard, and a low-glare night focus mode.

## Run

```bash
npm install
npm run dev
```

Production:

```bash
npm run build
npm start
```

Open the app in Safari on the iPad, then use Share → Add to Home Screen. The manifest and Apple web-app tags open it standalone, edge to edge.

Deep-link a mode with `?mode=standby`, `?mode=wallboard`, or `?mode=night`.

## Modes

Auto mode follows India Standard Time:

- Live wallboard: weekdays 09:15–15:30
- StandBy desk: 06:00–09:15 and 15:30–21:00, plus weekends 06:00–21:00
- Night focus: 21:00–06:00

Swipe horizontally, use the arrow keys, or tap the bottom hint to switch by hand. Manual choice pauses Auto until you turn it back on.

## Data

- Weather is the current city. The desk tries the browser location, then `/api/weather` uses Vercel IP headers or a public IP lookup, and falls back to Pune only if both fail. Settings can lock a city through Open-Meteo geocoding. The choice is stored on the iPad. Conditions refresh about every 30 minutes, and polling pauses while the page is hidden.
- Panchang (paksha, tithi, vara) is calculated in the browser from the Moon–Sun ecliptic elongation. Vara changes at local sunrise.
- `/api/market` reads Yahoo Finance for NIFTY 50 (`^NSEI`), India VIX (`^INDIAVIX`), COMEX gold (`GC=F`), WTI crude (`CL=F`), USD/INR, global cues S&P 500 (`^GSPC`) and Nasdaq (`^IXIC`), nine NSE sector indices, and the open-call symbols (for example `RELIANCE.NS`). Gold and crude are INR proxies, not official MCX prints. Quotes load once on open and can be refreshed from Settings. Recurring polls run only on weekdays during NSE 09:00–15:45 IST or MCX 09:00–23:55 IST: every 30 seconds while the NSE cash session is live, otherwise every 60 seconds. Nights and weekends skip recurring polls until the next open. Polling pauses while the page is hidden. The server cache is about 25 seconds. With Auto sectors on, focus is the sector beating Nifty, avoid is the sector lagging it, and trap risk comes from India VIX plus the Nifty move.

A remote https JSON URL in Settings can refresh the sector, calls, trap state, and priorities. Private hosts are rejected.

## Desk controls

The corner gear opens Settings: Battery Saver, Show seconds, city, focus and avoid sectors, trap risk, open calls, the calendar note, wake lock, full screen, night brightness, and the remote feed. The expand icon beside the gear enters true full screen where the browser allows it. A Home Screen web app hides that icon and explains that Safari is required. The city lock and desk fields are stored in `localStorage`.

Battery Saver is on by default. The flip clock shows `HH:MM`, wakes on the next minute boundary, and still folds when a digit changes or when you tap to demo. Cards use a matte dark fill instead of a live frosted blur, and idle ambient motion pauses. Turn Battery Saver off for `HH:MM:SS` and the full ambient motion, or turn Show seconds on if you want the seconds clock while keeping the quieter cards.

StandBy and Night show a clock, a countdown to the next NSE open, NSE close, or MCX close (weekends count to Monday 09:15 IST), and overnight global cues. Night replaces the old priority list with a month calendar.

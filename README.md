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

- Weather is Pune via Open-Meteo, refreshed about every 15 minutes.
- Panchang (paksha, tithi, vara) is calculated in the browser from the Moon–Sun ecliptic elongation. Vara changes at sunrise in Pune.
- `/api/market` reads Yahoo Finance for NIFTY 50 (`^NSEI`), India VIX (`^INDIAVIX`), COMEX gold (`GC=F`), WTI crude (`CL=F`), and USD/INR. Gold and crude are shown as INR proxies and labeled as such — they are not official MCX prints. Quotes are cached for about 60 seconds. If the feed fails, the desk keeps the last good payload or shows an offline state.

A remote https JSON URL in Settings can refresh the sector, calls, trap state, and priorities. Private hosts are rejected.

## Desk controls

The corner gear opens Settings: focus and avoid sectors, trap risk, open calls, the three priorities, wake lock, night brightness, and the remote feed. Priorities and the focus timer are stored in `localStorage`.

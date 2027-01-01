# Pulse · iPad Desk

Run `npm ci` and `npm run dev` for local development.

## Test on iPad

Use a trusted Wi-Fi network shared by the Mac and iPad. On a Mac with Wi-Fi on en0, run

```sh
npm run build
npm run preview -- --host "$(ipconfig getifaddr en0)" --port 4173 --strictPort
```

Open the printed network URL in Safari, choose Share → Add to Home Screen, enable Open as Web App if shown, and launch Pulse from its icon. Keep the server running. The system status bar may remain visible. The preview is for local testing only. The feed handlers in api run as Vercel Functions in production and as Vite middleware locally. Deploy the whole repository with vercel.json, since serving dist alone omits those handlers.

Layouts and tasks use local browser storage. A different address or installation may have separate settings.

The previous Next.js project is preserved in [legacy](legacy/README.md).

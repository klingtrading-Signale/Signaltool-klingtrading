# A++ Signal Webtool – Auto-Trade (Demo) v2 (ohne Journal)
- ES 12.5$, MES 1.25$, NQ 5$, MNQ 0.5$ (Tickwerte)
- Max‑Risiko (USD) Feld
- Mini→Micro: Empfehlung + optionaler Auto‑Switch
- Auto‑Trade (OKX Simulationsmodus)

## Struktur
/
├─ index.html
├─ style.css
├─ app.js
└─ api/
   ├─ ping.js
   └─ trade.js

## Setup
1) Repo auf GitHub hochladen (genau diese Struktur).  
2) In Vercel importieren → Deploy.  
3) Env Vars: `OKX_KEY`, `OKX_SECRET`, `OKX_PASSPHRASE` → Redeploy.  
4) Test: `/api/ping` → `{ ok: true }`.

## Nutzung
- „Max‑Risiko (USD)“ setzen, Markt/Entry/SL wählen.  
- Wenn ES/NQ nicht ins Limit passt: Empfehlung für MES/MNQ; mit Haken „Auto Micro“ wird automatisch umgestellt.  
- „Signal erstellen“ → „Auto‑Trade (Demo)“ (Crypto-Perp).

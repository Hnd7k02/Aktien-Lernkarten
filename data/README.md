# Daten Börsen-Atlas

Stand: Ende November 2026 (`meta.json` → `asOf`). Alle Beträge in **Mrd. USD**.

## `companies.json`

225 Karten, ein Objekt pro Firma.

| Deck | Rangliste | Privat | KI-Bonus | Total |
|---|---|---|---|---|
| `ch` Schweiz | 50 | 4 (Rolex, MSC, Vitol, Trafigura) | – | 54 |
| `us` USA | 100 | 6 (OpenAI, Databricks, Stripe, Waymo, Anduril, SSI) | 4 (Sandisk, Cadence, Synopsys, Constellation) | 110 |
| `world` Welt ohne USA/CH | 50 | 5 (ByteDance, Revolut, Ant Group, Canva, Mistral) | 6 (Schneider, Foxconn, Tokyo Electron, Advantest, SoftBank, Cambricon) | 61 |

68 Firmen haben eine KI-Rolle (`ai`).

| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | string | eindeutig, stabil (für Lernstand in localStorage) |
| `deck` | `ch` · `us` · `world` | Region |
| `group` | `ranked` · `private` · `aiBonus` | Rangliste, private Firma, KI-Firma ausserhalb der Rangliste |
| `rank` | number \| null | Rang im Deck nach Börsenwert (nur `ranked`, lückenlos 1…n) |
| `name` | string | Anzeigename |
| `aliases` | string[] | weitere Namen; werden in «Wer bin ich?» geschwärzt |
| `ticker` | string | Ticker · Börse, bei privaten «nicht kotiert» |
| `hq` | string | Hauptsitz (Stadt) |
| `country` | string | ISO-Code, Name in `meta.countries` |
| `sector` | string | Schlüssel aus `meta.sectors` |
| `marketCapUsdBn` | number \| null | Börsenwert (kotierte Firmen) |
| `valuation` | `{usdBn, note}` \| null | letzte Bewertung privater Firmen, `note` = Anlass und Datum |
| `revenueNote` | string \| null | nur bei Firmen ohne Bewertung (Rolex, MSC, Vitol, Trafigura) |
| `badge` | string \| null | z.B. «IPO November 2026» |
| `listingNote` | string \| null | z.B. «Rechtssitz Zürich, Börse New York» |
| `summary` | string | ein Satz: was die Firma macht |
| `facts` | string[] | 2–3 Fakten |
| `ai` | `{stations, role}` \| null | Stationen der KI-Kette (`meta.aiChain`), erste = Hauptrolle; `role` = Satz |
| `mnemonic` | string \| null | Merksatz |
| `sources` | string[] | IDs aus `meta.sources` für Bewertungen und 2026-Ereignisse |

## Regeln

- Texte sind recherchiert (Stand Nov. 2026). Fakten ohne Quelle sind Allgemeinwissen. Bei Zweifeln: melden, nicht still ändern.
- Die Schweiz-Liste zählt Firmen mit Sitz in der Schweiz, auch wenn sie im Ausland kotiert sind.
- Franken-Werte werden gerechnet: `usd × meta.fx.usdChf`.

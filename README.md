# Nada (ندى)

Nada forecasts, coaches and measures water harvested from air with a low-cost hydrogel tray that needs no electricity. It is a mobile-first web app in English and Arabic (right-to-left), built for the Tatweer Hackathon Edition 2, Track 1: Environment.

Every number in the app carries a badge that says where it comes from:

| Badge | Meaning |
|---|---|
| **Modelled** | Computed by the Nada model from the weather forecast. Ranges come from the low and high parameter values. |
| **Measured** | Read from a tray's load cell (or a weighed cup). |
| **Source** | Taken from a published source, linked. |
| **Simulated** | Generated for demonstration. Never added to Measured totals. |

## What the app does

| Screen | Job |
|---|---|
| **Tonight** | Pick a site in Al Dhafra (or use your location). See tonight's expected grams per tray with an uncertainty band, a Good / Fair / Poor verdict with its reason, the best uncover window and the predicted uptake curve, from the live Open-Meteo forecast. |
| **Coach** | Three timed steps: uncover, close and move into the sun, collect. Optional browser reminders and a calendar file. |
| **Tray** | One tray live: captured grams, humidity and temperature, measured curve over the forecast, forecast error by night, calibration of the model from the tray's own curve, weighed-cup entry. Simulated mode until hardware exists. |
| **Network** | Map of every registered tray, last-night yield, forecast vs measured, total water captured to date, CSV export. Optional simulated trays, kept separate. |
| **Kit** | Trays needed and litres expected for drinking water (WHO 2 L per adult per day) or a custom need, over N nights at a site. |
| **Method** | Equations, parameter table with sources, limitations and the hardware build. |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # model and API tests (vitest)
npm run build      # static site in dist/
```

Preview the sky at another time of day with `?sky=05:30` (Gulf time).

Without a tray API the app runs fully on forecasts and Simulated mode. To show measured data, deploy the API (below) and set `VITE_NADA_API` to its URL at build time.

## Deploy

**Web app (GitHub Pages, free).** The workflow in `.github/workflows/deploy.yml` tests, builds and publishes on every push to `main`. Turn it on once: repository **Settings → Pages → Source: GitHub Actions**. The site is then served at `https://<owner>.github.io/nada/`. To connect the tray API, add a repository variable `NADA_API` (Settings → Secrets and variables → Actions → Variables) with the Worker URL.

The same build also works on Cloudflare Pages or Vercel (build command `npm run build`, output `dist`; `public/_redirects` and `vercel.json` handle client-side routes).

**Tray API (Cloudflare Workers + D1, free tier).**

```bash
cd worker
npm install
npx wrangler login
npx wrangler d1 create nada            # copy the database_id into wrangler.toml
npm run db:init                        # creates the tables
npx wrangler secret put INGEST_KEY     # a long random string; the ESP32 sends it
npm run deploy                         # prints https://nada-api.<you>.workers.dev
```

Register a tray:

```bash
curl -X POST https://nada-api.<you>.workers.dev/api/devices \
  -H "X-Nada-Key: $INGEST_KEY" -H "content-type: application/json" \
  -d '{"id":"liwa-01","name":"Liwa Village A","site_id":"liwa-village","lat":23.12,"lon":53.77,"gel_g":100,"area_m2":0.04}'
```

D1 is used instead of Workers KV because KV's free tier allows 1,000 writes a day, which one tray posting every minute would exceed.

## The model

All parameters live in [`model/params.ts`](model/params.ts) as low / mid / high values, each with its source or marked `ASSUMPTION` or `CONFIG`.

**Equilibrium uptake** (g water per g dry gel, RH as a fraction):

```
u_eq(RH) = a·RH / (1 − b·RH),   a = 2.86, b = 0.228
```

Two-point fit to 0.92 g/g at 30% RH and 2.38 g/g at 70% RH for CaCl₂-loaded polyacrylamide hydrogels ([Hoogendoorn et al., arXiv:2311.03218](https://arxiv.org/abs/2311.03218)). It gives about 3.2 g/g at 90% RH. Outside 30–70% RH the curve is extrapolated and the UI marks it UNVALIDATED. Low and high cases are 0.7× and 1.2× mid (ASSUMPTION: other recipes and home-made gels). Cross-check: salt–biomass films reach 0.64–0.96 g/g at 15–30% RH ([PMC9120194](https://pmc.ncbi.nlm.nih.gov/articles/PMC9120194/)).

**Kinetics:** `du/dt = (k·u_eq(RH(t)) − u) / τ`, solved exactly for each hour; u falls when RH falls. τ is 1 / 3 / 6 h (ASSUMPTION; thin films cycle 14–24 times a day per PMC9120194, a tray gel several mm thick is slower). k = 1 until calibrated.

**Tray:** 100 g dry gel on 0.04 m² by default (CONFIG, editable on the Tray screen).

**Plausibility:** forecasts above 1.34 kg m⁻² per night are flagged, not clipped (overnight uptake of a lignosulfonate/chitosan/CaCl₂ hydrogel, review [PMC13521032](https://pmc.ncbi.nlm.nih.gov/articles/PMC13521032/)). With the default 100 g on 0.04 m², humid nights exceed this; the flag is shown.

**Release and collection:** liquid = captured × r × c with r = 0.5 / 0.7 / 0.9 and c = 0.3 / 0.5 / 0.7 (ASSUMPTIONS). The app shows *water captured from air* (Measured by the load cell) separately from *liquid collected* (Modelled until the cup is weighed).

**Times:** uncover at sunset; close at the modelled peak and no later than the sun at 5°; collect after 4 hours of sun above 15° with cloud below 70% (ASSUMPTION). Verdict: Good from 1.5 g/g, Fair from 0.8 g/g (ASSUMPTION).

**Calibration:** `calibrate(series, gelGrams)` fits τ (log grid 0.25–12 h) and k (closed-form least squares) to one night's mass curve. It flags negative load-cell drift and refuses fewer than four points. The interface is small so a Bayesian fit can replace it.

**Tests** (`npm test`) cover RH 0 and 1, missing hours, negative drift, Asia/Dubai time handling, band ordering, kit sizing, nightly measured yields and API validation.

## Hardware

The tray needs no electricity; the sensing kit only measures it.

Parts: ESP32 development board, HX711 load-cell amplifier, 5 kg bar load cell, SHT31 humidity and temperature sensor, USB power bank.

```
Load cell        HX711            HX711            ESP32            SHT31            ESP32
  red    ─────── E+                 VCC    ─────── 3V3                VIN    ─────── 3V3
  black  ─────── E−                 GND    ─────── GND                GND    ─────── GND
  white  ─────── A−                 DT     ─────── GPIO 16            SDA    ─────── GPIO 21
  green  ─────── A+                 SCK    ─────── GPIO 4             SCL    ─────── GPIO 22
```

Firmware: [`hardware/nada_tray/nada_tray.ino`](hardware/nada_tray/nada_tray.ino). Set Wi-Fi, the API URL, the ingest key and the device id. Calibrate `CAL_FACTOR` by placing a known mass on the cell and adjusting until `grams` matches.

## Data schema

Each reading the tray posts to `POST /api/ingest` (header `X-Nada-Key`), singly or as an array of up to 500:

```json
{ "device_id": "liwa-01", "ts": "2026-12-17T22:15:00Z", "grams": 612.4, "rh": 71.2, "temp_c": 18.3 }
```

`ts` is ISO 8601 or Unix seconds; `grams` is the load-cell mass (any tare: Nada uses differences). D1 tables: `devices`, `readings`, `forecasts` ([`worker/schema.sql`](worker/schema.sql)). A cron at 16:00 Gulf time stores each tray's forecast before the night so forecast vs measured compares against a real prior forecast.

Nights run 15:00 to 12:00 next day, Gulf time. Measured capture for a night = peak mass minus the lowest evening mass (15:00–22:00).

CSV export columns: `provenance, device_id, name, site_id, lat, lon, night, captured_g, captured_provenance, forecast_low_g, forecast_mid_g, forecast_high_g, forecast_provenance, error_g, error_pct`. Measured and simulated trays export to separate files.

## Limitations

- The isotherm comes from two laboratory points on one gel family. Home-made gels will differ.
- τ, r and c are assumptions until tray data calibrates them.
- Uptake depends only on RH; gel temperature, solar heating, wind and dust are not modelled.
- Forecasts describe a grid cell at 2 m. Air just above a tray on the sand can differ.
- Load cells drift with temperature; Nada flags readings below the evening baseline.
- Water from salt-loaded gels has not been tested for drinking quality here. Test before drinking.
- Site coordinates are approximate; the forecast grid is coarser than their error.
- Arabic interface text should be reviewed by a native speaker.

## Stack

Vite, React, TypeScript, Tailwind CSS, visx (charts), MapLibre GL with OpenFreeMap tiles (no key), Open-Meteo (no key), Cloudflare Workers and D1. Fonts: Newsreader, Hanken Grotesk, IBM Plex Sans Arabic, Noto Naskh Arabic (self-hosted via Fontsource).

## Licence

[MIT](LICENSE)

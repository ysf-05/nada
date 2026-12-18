<div align="center">

# Thamad · ثمد

**Before you pay to pull water from the air, Thamad shows what the air at your site will really give, starting with the water your AC already throws away.**

Built for **Tatweer Hackathon Edition 2 · Track 1: Environment**  
Bilingual **English & Arabic (RTL)** · 17 years of hourly **ERA5** weather · **ESP32 + Cloudflare D1** measuring kit

[![Live Demo](https://img.shields.io/badge/Live_App-GitHub_Pages-1f6feb?style=for-the-badge)](https://ysf-05.github.io/thamad/)
[![Track](https://img.shields.io/badge/Tatweer_Hackathon_Ed._2-Track_1:_Environment-d97706?style=for-the-badge)](#why-thamad)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)

<br />

![Thamad Site check for Liwa Village](docs/screenshots/site-check.jpg)

</div>

---

## Why Thamad

| | |
| :--- | :--- |
| **Protect** | Al Dhafra's groundwater. Abu Dhabi uses about 20 times what rain puts back into its aquifers ([Gulf Today, Aug 2025](https://www.gulftoday.ae/news/2025/08/05/groundwater-meets-71-per-cent-of-abu-dhabis-total-water-needs)). |
| **Threat** | Water from air is bought on label numbers. Sized from its label, one machine in Liwa leaves the tank empty on 45% of days, and machine water takes 110 to 170 times the energy of desalinated water. Meanwhile, the water air conditioners pull from the air goes down the drain. *(Modelled)* |
| **Evidence** | A backtest with rules fixed before the data arrived: Thamad's sizing cuts empty-tank days to 0.1% or less wherever a machine can work. Every plan counts free AC water first and shows the litres taken off wells and the energy used. *(Modelled; [RULES.md](docs/proof/RULES.md), [RESULTS.md](docs/proof/RESULTS.md))* |

**Who it is for:** whoever decides to buy water from air for a site off the pipe network in Al Dhafra: farm owners, desert camp and reserve operators, municipal parks and beaches, and the sellers who need honest sizing so their customers do not run dry. Thamad answers one decision: how much free AC water the site already has, how many machines and how big a tank cover the rest, and what that costs in energy.

**Free water first.** Thamad plans in this order: water the building's air conditioning already condenses (no extra energy), then passive trays (no power), then machines only for the gap, and only where there is no pipe.

## What Thamad does

| Page | What it does |
| :--- | :--- |
| **Site check** (home) | Pick a site. Month-by-month P50 (typical day) and P90 (9 days in 10) output from 2010 to 2026 hourly ERA5 weather for a Watergen GEN-M1 machine, a passive tray, and **AC water** (condensate from a building's fresh air, for the flow you enter). |
| **Plan** | Size a supply for a number of people. Count AC water first, then machines sized three ways, each replayed on every day since 2010. An **Impact** panel shows a year's water split into AC water, machine water and what still comes from a well or tanker, the machines' electricity, and kWh per m³ next to seawater desalination. Also the tank each fleet size needs, trays, or a tank alone. |
| **Certificate** | A printable yield statement for a site: machine, tray and AC water by month, machine kWh per litre, limits stated. |
| **Proof** | The backtest, with its rules committed before any data was downloaded ([RULES.md](docs/proof/RULES.md), [RESULTS.md](docs/proof/RESULTS.md)). |
| **Measure** | The ESP32 kit's live readings, forecast vs measured, and calibration. Measured nights are what correct the long-term figures for a site. |
| **Observatory** | Map of measuring sites with their error and totals, with CSV export. |
| **Tonight / Coach** | Tonight's forecast and timings for a passive tray (secondary). |
| **Method** | Equations, parameters with sources or `ASSUMPTION` tags, sources considered and left out, limits, hardware. |

## What the backtest found

All values are **Modelled** (ERA5 + Thamad's models, mid case); see [RESULTS.md](docs/proof/RESULTS.md) for every site.

- **Sizing from the brochure leaves sites short.** A site needing 100 L/day, sized at one Watergen GEN-M1 from its 220 L/day rating, ran its 200 L tank dry on 0.3% of held-out days (2024 to 2026) on the Marawah coast and on 45% in Liwa Village.
- **Thamad's P90 sizing works where machines can.** At the seven sites where a fleet can cover the worst month, the tank ran dry on 0.1% of held-out days or fewer.
- **Inland, no fleet of machines alone is enough.** In Liwa the model gives days in the cool, dry months when a machine makes nothing, so a tank sized to those spells is needed. The Plan page shows the tank each fleet size needs.
- **Machine water is energy-hungry.** Over the record a GEN-M1 uses 0.40 kWh per litre on the coast to 0.62 kWh per litre in Liwa (ASSUMPTION: rated-point power while running), against under 3.6 kWh per m³ for seawater desalination ([Masdar](https://masdar.ae/-/media/corporate/projects/downloads/renewable-energy-desalination-pilot/desal-factsheet.pdf)).
- **AC water is a summer source.** In Liwa, each 1,000 m³/h of fresh air through an AC coil gives about 52 L a day over the year and 120 L on a median September day, and nothing in winter.
- **Forecasting barely helps a passive tray.** Even the best possible open and close hours each night, chosen with the real weather known in advance, add only 3.1% to 5.7% water over a fixed 18:00 to 07:00 timer. Thamad no longer presents forecasting as the reason to use it.

## Visual Tour

| Plan · Impact | Proof · Pre-registered backtest |
| :---: | :---: |
| ![Plan page with AC water counted first and the Impact panel](docs/screenshots/plan.jpg) | ![Proof page with the backtest tables](docs/screenshots/proof.jpg) |
| **Free water first**: AC water counted before machines, the year's water split, and energy per m³ against desalination. | **Rules fixed before the data**: brochure, average, P90 and storage plans scored on held-out days for nine sites. |

| Site check · AC water | Tonight · Sunset forecast |
| :---: | :---: |
| ![AC water tab on Site check](docs/screenshots/ac.jpg) | ![Tonight screen in Sunset mode](docs/screenshots/tonight-sunset.jpg) |
| **Water your AC already makes**, by month, for the fresh-air flow you enter. | **The passive tray coach**, Thamad's original night-by-night view. |

Thamad adapts its sky, sun and moon arc, wildlife silhouettes and map theme to the four phases of the Al Dhafra day (`?sky=sunset`, `?sky=night`, `?sky=sunrise`, `?sky=day`).

## Radical Scientific Honesty

Every figure in Thamad carries a provenance badge so judges, researchers, and operators can always distinguish modelled estimates from measured water and demo data:

| Badge | Meaning |
| :--- | :--- |
| **Modelled** | Computed by Thamad's models (tray sorption, machine condenser, AC condensate) from ERA5 reanalysis or live Open-Meteo forecasts. Ranges come from low and high parameter bounds. |
| **Measured** | Read directly from a tray's HX711 load cell or a manually weighed collection cup. |
| **Source** | Taken directly from a cited peer-reviewed paper or live weather source. |
| **Simulated** | Generated by the physics simulator for preview before hardware is connected. **Never** mixed into Measured totals. |

---

## Long-term yield

- **Weather:** hourly ERA5 reanalysis 2010 to 2026 for nine sites, downloaded by the `Fetch climate data` workflow (`scripts/fetch-climate.mjs`) into `data/era5/`.
- **Machine:** output scales with the water the air holds above the saturation of a cold coil, anchored to the [Watergen GEN-M1](https://www.watergen.com/wp-content/uploads/2020/10/Watergen-GEN-M1-Spec.pdf) rated point (220 L/day at 26.6 °C, 60% RH; runs at 15 to 40 °C, RH ≥ 15%). Capped at the maker's stated maximum of [220 L/day](https://www.watergen.com/wp-content/uploads/2021/11/GEN-M1-Brochure.pdf). Coil temperature 10 / 7 / 4 °C is an `ASSUMPTION`. Constant airflow is assumed, so likely optimistic in hot, dry air.
- **Tray:** every night through the sorption model below.
- **AC water:** litres = 1.2 kg/m³ × fresh-air flow × (outdoor humidity ratio − that of saturated air leaving the coil), the method of the [KAUST condensate study](https://sustainabilitysdgs.kaust.edu.sa/assets/pdf/sdg6_evd/FeasibilityStudy%20on%20Condensate%20Water%20rev1.pdf). Coil 11 °C (KAUST); 13 / 9 °C and "AC on at 22 °C or warmer" are `ASSUMPTION`s. Stored per 1,000 m³/h, all day or 07:00 to 18:00.
- **Machine energy:** rated-point power (350 Wh/L × 220 L/day ÷ 24 h ≈ 3.2 kW) for every hour a machine runs and condenses (`ASSUMPTION`); kWh per litre = energy ÷ litres over the record.
- **Left out:** dew and fog nets; a collector measured in Abu Dhabi gathered almost no water ([Khalifa University](https://khazna.ku.ac.ae/en/publications/dew-fog-and-rain-collector-in-a-hyper-arid-climate-case-study-in-/)).
- **P50 / P90:** per calendar month, the median day and the day reached on 9 days in 10.
- **On-site correction:** the ratio of measured to modelled water over a kit's nights scales the long-term record (measure-correlate-predict).

## The Physics Model

All model parameters live in [`model/params.ts`](model/params.ts) as `low / mid / high` values, each explicitly linked to a source or flagged `ASSUMPTION` / `CONFIG`.

- **Equilibrium sorption isotherm** (g water per g dry gel, RH as fraction `0–1`):
  ```text
  u_eq(RH) = (a · RH) / (1 − b · RH),    a = 2.86,  b = 0.228
  ```
  Two-point fit to `0.92 g/g` at 30% RH and `2.38 g/g` at 70% RH for CaCl₂-loaded polyacrylamide hydrogels ([Hoogendoorn et al., arXiv:2311.03218](https://arxiv.org/abs/2311.03218)), cross-checked against salt–biomass films (`0.64–0.96 g/g` at 15–30% RH, [PMC9120194](https://pmc.ncbi.nlm.nih.gov/articles/PMC9120194/)). Outside 30–70% RH, values are extrapolated and explicitly flagged **UNVALIDATED** in the UI. Low and high cases span `0.7×` to `1.2×` mid.
- **Kinetics**: `du/dt = (k · u_eq(RH(t)) − u) / τ`, solved analytically per hour step (so `u` drops accurately if RH falls). `τ = 1 / 3 / 6 h` (`ASSUMPTION`); `k = 1` until calibrated from a tray's own readings.
- **Plausibility ceiling**: Forecasts exceeding `1.34 kg m⁻²` per night (reported overnight ceiling for lignosulfonate/chitosan/CaCl₂ hydrogels, [PMC13521032](https://pmc.ncbi.nlm.nih.gov/articles/PMC13521032/)) are **flagged, never silently clipped**.
- **Release & collection**: `liquid = captured × r × c` (`r = 0.5 / 0.7 / 0.9`, `c = 0.3 / 0.5 / 0.7`, `ASSUMPTION`). Captured air moisture (load cell) is always displayed separately from liquid collected (modelled until weighed).
- **On-device calibration**: `calibrate(series, gelGrams)` fits `τ` (log grid `0.25–12 h`) and `k` (closed-form least squares) to a night's mass curve, flags negative load-cell drift, and refuses under-sampled nights (`< 4` points).

---

## Hardware & Edge Telemetry

The hydrogel tray itself uses **zero electricity**; the optional sensing kit measures yield and feeds the Network map.

**Bill of Materials**: ESP32 dev board · HX711 load-cell amplifier · 5 kg bar load cell · SHT31 humidity/temperature sensor · USB power bank.

```text
Load cell        HX711            HX711            ESP32            SHT31            ESP32
  red    ─────── E+                 VCC    ─────── 3V3                VIN    ─────── 3V3
  black  ─────── E−                 GND    ─────── GND                GND    ─────── GND
  white  ─────── A−                 DT     ─────── GPIO 16            SDA    ─────── GPIO 21
  green  ─────── A+                 SCK    ─────── GPIO 4             SCL    ─────── GPIO 22
```

- **Firmware**: [`hardware/thamad_tray/thamad_tray.ino`](hardware/thamad_tray/thamad_tray.ino) — posts `{ device_id, ts, grams, rh, temp_c }` every 5 minutes via NTP time and `X-Thamad-Key`.
- **Edge API**: [`worker/`](worker/) — Cloudflare Workers + D1 (`devices`, `readings`, `forecasts` in [`worker/schema.sql`](worker/schema.sql)), with a daily 16:00 Gulf-time cron that snapshots prior forecasts so *Forecast vs. Measured* compares against real locked-in predictions.

---

## Quick Start

```bash
npm install
npm run dev        # local dev server (http://localhost:5173)
npm test           # Vitest suite: physics model, calibration, yields & API validation
npm run build      # TypeScript check + production static bundle in dist/
```

**Tip for judges & demos**: Jump directly to any time-of-day sky phase with `?sky=sunset`, `?sky=night`, `?sky=sunrise`, or `?sky=day` (or `?sky=05:30` Gulf time), and toggle **عربي** in the top-right pill for full Arabic RTL mirroring.

### Deploy

- **Web app (GitHub Pages)**: [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs `npm ci`, `npm test`, and `npm run build` on every push to `main` and publishes automatically. Add a repository variable `THAMAD_API` to connect a live Cloudflare Worker.
- **Tray API (Cloudflare Workers + D1)**:
  ```bash
  cd worker
  npm install
  npx wrangler login
  npx wrangler d1 create thamad            # paste database_id into wrangler.toml
  npm run db:init
  npx wrangler secret put INGEST_KEY
  npm run deploy
  ```

---

## Repository Structure

```text
thamad/
├── src/                    # React + TypeScript bilingual (EN / AR RTL) web app
│   ├── components/
│   │   ├── thamad/           # Sky-reactive ThamadLogo, Shell, TrayArt, provenance Badges
│   │   └── sky/            # Four-sky Al Dhafra canvas, Sun/Moon arc, wildlife silhouettes
│   ├── pages/              # Tonight, Coach, Tray, Network, Kit, Method
│   ├── model/              # Sorption isotherm, kinetics, solar geometry, calibration
│   ├── i18n/               # Full English & Arabic RTL strings and formatters
│   └── lib/                # Open-Meteo client, tray simulator, CSV & .ics generators
├── model/                  # Standalone model package + Vitest unit tests (model.test.ts)
├── worker/                 # Cloudflare Workers + D1 telemetry API & cron forecaster
├── hardware/thamad_tray/     # ESP32 + HX711 + SHT31 Arduino firmware
├── public/                 # Al Dhafra sky paintings, wildlife silhouettes, static assets
└── docs/screenshots/       # Showcase captures across all four sky phases
```

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Recharts, MapLibre GL + OpenFreeMap (keyless), Wouter, Radix UI
- **Data & Weather**: Open-Meteo Forecast API (keyless), Cloudflare Workers + D1
- **Hardware**: ESP32, HX711 (5 kg load cell), SHT31 (temperature & humidity)
- **Typography**: Cormorant Garamond, Plus Jakarta Sans, IBM Plex Sans Arabic, Amiri, JetBrains Mono

---

## Known Limitations

- The sorption isotherm is fitted to two published laboratory points on one hydrogel family; home-made gels will vary until calibrated.
- `τ`, `r`, and `c` remain explicit `ASSUMPTION` parameters until calibrated by local tray data.
- Uptake models relative humidity only; gel surface temperature, wind shear, and desert dust are not yet modelled.
- Water harvested from salt-loaded hydrogels has not been potability-tested here — test water quality before drinking.
- AC water counts only the fresh air through the coil; water from people and cooking indoors is left out, and AC condensate is not drinking water without treatment.
- Machine energy assumes rated-point power whenever a machine runs; real machines throttle, so treat kWh per litre as an estimate.
- Nothing is yet corrected with a measured night at any site.

---

## Licence

[MIT](LICENSE)

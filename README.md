# Thamad · ثمد

**How much well water could a farm’s air conditioning replace?**

[Open Thamad](https://ysf-05.github.io/thamad/) · [Watch the walkthrough](https://ysf-05.github.io/thamad/walkthrough.mp4) · [Reproduce the figures](docs/proof/REUSE.md) · [View the nine-site CSV](docs/proof/reuse.csv)

Tatweer Hackathon Edition 2 · Track 1 Environment · Al Dhafra · English and Arabic

![The Liwa irrigation example, showing potential reuse and remaining well supply](docs/screenshots/reuse.jpg)

## A decision for one irrigation line

Fresh groundwater occurs around the Liwa crescent. Excessive extraction puts pressure on reserves and can increase salinity. The [Environment Agency – Abu Dhabi](https://www.ead.gov.ae/en/Media-Centre/News/022021-Groundwater-Feature) reported in 2021 that pumping across the emirate was roughly 20 times natural recharge. See also the [2024 State of Environment report, groundwater chapter](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48).

Consider a farm manager in Liwa with a ventilated building beside a well-fed landscape irrigation line. The AC drains condensate during cooling. Would a tank make enough of it usable to justify a retrofit? How often would the line still need the well?

Thamad replays 6,178 days of weather. It credits water only when it can meet that line’s demand. The operator can estimate payback from quotes, compare backup equipment and record paired meter readings. Existing [condensate calculators](https://www.buildinggreen.com/blog/revised-air-conditioner-condensate-calculator-available-buildinggreencom) estimate collection. Our contribution is the link between local weather, daily demand, storage, alternative supply and a check on actual well use.

## Try it in one minute

1. Open **Reuse** in Liwa Village and press **Reset**. The example uses 100 L/day, a 200 L tank, 1,000 m³/h of outdoor air, 24-hour ventilation and 80% recovery. These are illustrative inputs for one landscape line. Use actual outdoor airflow, excluding recirculated air.
2. The model replaces **13,892 of 36,500 L/year** (38.1%). The well still supplies 22,608 L over about 278 days. Compare January with August in the monthly chart.
3. Set storage to zero. Reuse falls to **12,536 L/year**. The tank adds 1,356 L/year. Reset, then test 25% lower yield. Potential substitution falls to 11,187 L/year.
4. Select **Compare sites** and choose Delma. The same scenario yields 27,120 L/year of potential reuse. Open **Evidence** to see why coastal weather estimates need a meter check.
5. **Field log** starts empty. It stores manually entered readings on the current device and exports CSV. No login, hardware or paid API is needed for the core replay.

**Evidence boundary.** These numbers come from weather and models. We have no verified human usability sessions, metered pilot results or local partnership to report. The [remote test protocol](docs/TESTING.md) describes how to collect evidence. Automated checks and simulated tray data are separate.

## What would make this practical?

The farm operator supplies the well baseline and checks the ventilation schedule with a facilities technician. A qualified contractor assesses drainage, treatment, separation, permitted uses and maintenance before any installation. Never drink untreated condensate or tray water. Start with a meter check, then request a quote. If the annual avoided pumping cost cannot cover upkeep, the app reports no simple payback. The default example assumes no installation price or tariff.

[Backup](https://ysf-05.github.io/thamad/plan/) compares machine sizing against the remaining demand. Its reliability test starts full for comparability with the original study. [Yield](https://ysf-05.github.io/thamad/yield/) compares gross AC, machine and passive tray output. The [original backtest](docs/proof/RESULTS.md) used a different scenario without AC. At Liwa, one rated machine left demand unmet on 44.7% of held-out days. Two reduced this to 18.8%. A backup is still needed.

## Changes since 15 December

The project developed from a passive tray forecast into a well-water planning tool. The tray tests found only modest gains even with advance knowledge of the weather. The current build uses a daily AC balance, monthly shortfalls, a lower-yield scenario, cost inputs, nine-site comparisons, a [Delma weather cross-check](docs/proof/REUSE.md), a local field log and a printable yield report. It distinguishes stored AC water from machine production and the initial tank fill.

The optional **More** menu includes the tray monitor, observatory, forecast, coach, kit and methods. Tray readings are simulated unless a hardware feed is connected. The sky follows Gulf time and can be changed from the menu.

## Long-term yield

- **Weather:** hourly ERA5 reanalysis 2010 to 2026 for nine sites, downloaded by the `Fetch climate data` workflow (`scripts/fetch-climate.mjs`) into `data/era5/`.
- **Machine:** output scales with the water the air holds above the saturation of a cold coil, anchored to the [Watergen GEN-M1](https://www.watergen.com/wp-content/uploads/2020/10/Watergen-GEN-M1-Spec.pdf) rated point (220 L/day at 26.6 °C, 60% RH; runs at 15 to 40 °C, RH ≥ 15%). Capped at the maker's stated maximum of [220 L/day](https://www.watergen.com/wp-content/uploads/2021/11/GEN-M1-Brochure.pdf). Coil temperature 10 / 7 / 4 °C is an `ASSUMPTION`. Constant airflow is assumed, so likely optimistic in hot, dry air.
- **Tray:** every night through the sorption model below.
- **AC water:** litres = 1.2 kg/m³ × fresh-air flow × (outdoor humidity ratio − that of saturated air leaving the coil), the method of the [KAUST condensate study](https://sustainabilitysdgs.kaust.edu.sa/assets/pdf/sdg6_evd/FeasibilityStudy%20on%20Condensate%20Water%20rev1.pdf). Coil 11 °C (KAUST); 13 / 9 °C and "AC on at 22 °C or warmer" are `ASSUMPTION`s. Stored per 1,000 m³/h, all day or 07:00 to 18:00.
- **Machine energy:** rated-point power (350 Wh/L × 220 L/day ÷ 24 h ≈ 3.2 kW) for every hour a machine runs and condenses (`ASSUMPTION`); kWh per litre = energy ÷ litres over the record.
- **Left out:** dew and fog nets; a collector measured in Abu Dhabi gathered almost no water ([Khalifa University](https://khazna.ku.ac.ae/en/publications/dew-fog-and-rain-collector-in-a-hyper-arid-climate-case-study-in-/)).
- **P50 / P90:** per calendar month, the median day and the day reached on 9 days in 10.
- **On-site checks** use a separate local log. No automatic correction is applied to the climate series.

## The Physics Model

All model parameters live in [`src/model/params.ts`](src/model/params.ts) as `low / mid / high` values, each explicitly linked to a source or flagged `ASSUMPTION` / `CONFIG`.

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
npm ci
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
│   ├── pages/              # Reuse, Field, Plan, Proof, Yield and optional tray tools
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
- **Typography**: Cormorant Garamond, Plus Jakarta Sans, IBM Plex Sans Arabic, Amiri

---

## Known Limitations

- The sorption isotherm is fitted to two published laboratory points on one hydrogel family; home-made gels will vary until calibrated.
- `τ`, `r`, and `c` remain explicit `ASSUMPTION` parameters until calibrated by local tray data.
- Uptake models relative humidity only; gel surface temperature, wind shear, and desert dust are not yet modelled.
- Do not drink water from the experimental trays.
- AC water counts only the fresh air through the coil; water from people and cooking indoors is left out, and AC condensate is not drinking water without treatment.
- Machine energy assumes rated-point power whenever a machine runs; real machines throttle, so treat kWh per litre as an estimate.
- Nothing is yet corrected with a measured night at any site.

---

## Licence

[MIT](LICENSE)

# Proof: rules fixed before the tests were run

Written and committed on 18 Dec 2026 (UAE), before the climate data was downloaded and before any
result was computed. The git history shows this file existing before `data/era5/` and before
`docs/proof/RESULTS.md`. If a rule changes after that, the change and its reason go at the bottom
of this file, and the original rule stays.

## Data

- Hourly ERA5 reanalysis (Copernicus C3S, via the Open-Meteo archive API) for nine Al Dhafra
  sites, 1 Jan 2010 to 30 Nov 2026: temperature, relative humidity, wind, cloud cover.
- Sites: Tal Moreeb, Liwa Village, Madinat Zayed, Ghayathi, Ruwais, Al Mirfa, Sila, Marawah coast,
  Delma Island.
- **Training years:** 2010 to 2023. **Held-out test:** 1 Jan 2024 to 30 Nov 2026. Plans are made
  from training years only and then scored on the held-out period.

## Models (as in `src/model/`, unchanged for the test)

- **Passive tray:** Nada's sorption model (`params.ts`), 100 g dry gel, low / mid / high cases.
- **Water-from-air machine (AWG):** a condensation model anchored to the published rated point of
  the Watergen GEN-M1 (220 L/day at 26.6 °C and 60% RH; operating range 15 to 40 °C and RH of 15%
  or more, from the maker's spec sheet). Output scales with the water the air holds above the
  saturation of a cold coil. Coil temperature is an ASSUMPTION (low / mid / high cases).

## Test 1: Does sizing from the brochure leave a site short?

A site needs **100 litres a day** (50 people at 2 L, the WHO default). Three plans, each a whole
number of GEN-M1 machines:

1. **Brochure plan:** need ÷ rated output.
2. **Average plan:** need ÷ the mean modelled daily output over the training years.
3. **Nada P90 plan:** need ÷ the lowest monthly P90 of modelled daily output over the training
   years (P90 = the output reached or exceeded on 90% of days in that month).

Scored on the held-out period, mid case, per site: the share of days on which the plan makes less
than the need, and the share of days a 2-day tank (200 L, starting full, refilled only by the
machines) is empty. Reported for every site, whatever the result.

## Test 2: Does forecasting help a passive tray?

Every night 2010 to 2026, per site, mid case:

- **Timer:** uncover at 18:00, close at 07:00 local time, every night.
- **Perfect forecast:** uncover at sunset, close at the hour of peak uptake before the sun is 5°
  up, knowing the real weather in advance (an upper bound on what any forecast can add).

Reported: the median and mean gain of the perfect forecast over the timer, in percent of captured
water. If the gain is small, the app will say so and stop presenting forecasting as the reason
to use Nada.

## What these tests do not show

- They compare models with reanalysis, not with measured machines or trays. That gap is what a
  Nada measuring kit is for.
- ERA5 is a ~30 km grid. Coastal and oasis microclimates can differ from it.

## Changes after this file was committed

(none yet)

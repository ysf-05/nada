> **Archived experiment.** These rules belong to the original machine and tray tests. For the current irrigation planner see [the hourly model](REUSE.md) and [nine-site results](reuse.csv).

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

### 18 Dec 2026: Test 3 added

Added after Tests 1 and 2 were run and before Test 3 was computed. Tests 1 and 2 are unchanged.
Reason: in Test 1 the P90 plan sizes for the worst single day pattern and needs very large fleets
inland, while the brochure plan runs dry. A buyer with a tank needs a plan between the two.

**Test 3: Nada storage plan.** Same site need (100 L/day) and tank (200 L) as Test 1. The plan is
the smallest whole number of GEN-M1 machines for which the tank never ran empty on any day of the
training years (2010 to 2023), replaying every day in order with the tank starting full. Scored on
the same held-out period as Test 1, with the same two measures. If no number up to 200 machines
works, the result is reported as none.

### 18 Dec 2026: machine output cap and a true best window (after review)

Changed after all three tests had been run, because a review of the results found two problems.
The earlier results are in the git history (commit 0f7c871).

1. **Machine output cap.** The machine model had no ceiling, so on the humid coast it gave up to
   153% of rated output. The maker's brochure gives the GEN-M1's output as "up to 220 liters per
   day", so hourly output is now capped at 220 ÷ 24 L. Tests 1 and 3 were re-run with the cap.
2. **Test 2 upper bound.** The "perfect forecast" above is Nada's sunset-to-peak rule fed the real
   weather. It did worse than the timer on a median night at most sites, so it is not an upper
   bound. A **best window** is now also reported: every open hour and close hour between 15:00 and
   09:00 is tried with the real weather, mid case, and the most water is kept. No schedule that
   opens and closes the tray once a night can beat it. The original perfect-forecast columns stay.

### 18 Dec 2026: project renamed

The project is now called Thamad. "Nada" in the rules above is the same app; no rule changed.

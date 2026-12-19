# Reproduce the irrigation plan

The model takes [ERA5](https://open-meteo.com/en/docs/historical-weather-api) reanalysis via Open-Meteo, Copernicus C3S, CC BY 4.0. The archive covers January 2010 through November 2026. The planner uses the 16 complete years 2010–2025 to avoid underweighting December. Each record contains 140,256 hours in UAE local time. The nine records include Liwa and Tal Moreeb in the same grid cell with different elevation adjustments. Mezaira’a uses Liwa. Town-level estimates cannot resolve a particular building.

## Reproduction

Run from the repository root after installing the locked dependencies.

```sh
npm ci
npm test
npm run verify:report
```

The [report check](../../scripts/verify-report.mjs) regenerates all nine rows from the archived inputs and compares them with [reuse.csv](reuse.csv). The build runs the weather packer automatically. To reproduce the independent station comparison as well, use a POSIX shell with internet access.

```sh
curl -fL https://noaa-global-hourly-pds.s3.amazonaws.com/2019/41216399999.csv -o /tmp/delma-2019.csv
npx tsx scripts/check-delma.ts /tmp/delma-2019.csv
git diff -- src/model/delma-check.json
```

[Source](../../src/model/hourly.ts) · [Checks](../../tests/hourly.test.ts) · [NOAA comparison](../../src/model/delma-check.json)

## Hourly computation

The build rejects missing temperature or relative humidity and checks time origin, range, units and length. The packed files preserve all temperature tenths and integer humidity values in the supplied records. Each begins with the final year and elevation followed by temperature in tenths times 101 plus RH, all unsigned little-endian 16-bit values. Default map values come from the same engine. Custom settings are processed in a web worker.

The [KAUST feasibility study](https://sustainabilitysdgs.kaust.edu.sa/assets/pdf/sdg6_evd/FeasibilityStudy%20on%20Condensate%20Water%20rev1.pdf) motivates the 11 °C leaving-air design point and condensate balance. [ASHRAE Fundamentals](https://handbook.ashrae.org/Handbooks/F25/SI/F25_Ch01/F25_Ch01_si.aspx) supplies the moist-air relations. The model uses actual inlet volume and dry-air mass. Set P to standard pressure in Pa at the site's elevation, e to outdoor vapour pressure and T to outdoor temperature in kelvin.

- Dry air per hour is outdoor m³/h × (P − e) / (287.042 × T).
- Humidity ratio W is 0.621945 × e / (P − e). Multiply dry mass by the positive part of outdoor W minus saturated leaving-air W, then by the collected fraction. Approximate 1 kg as 1 litre. The 9 and 13 °C alternatives are sensitivity scenarios.
- Cooling requires an enabled AC hour and at least 22 °C outdoors. Coil temperature, collection and cooling availability are assumptions. Indoor sources, fan cycling and actual latent capacity remain unknown. Outdoor airflow must exclude recirculation.
- Fixed volume mode bypasses weather and collection efficiency. It repeats the entered post-loss quantity every day over the selected AC hours. Its annual equivalent assumes those conditions persist. Check several seasons before budgeting.
- Demand is uniform within the daily irrigation window. Schedules wrap midnight. Within each hour incoming water can immediately serve demand. The balance starts empty, carries remaining stock across days and years, spills above tank capacity and covers shortfalls from the well. Ending stock gets no credit. No evaporation, ageing, sub-hourly mismatch or downstream loss is modelled.
- Annual equivalents multiply the daily average by 365. The planner compares the current tank and capacities of 0, 0.25, 0.5, 1, 2 and 5 days of demand. The 95% rule is a screening choice. Prices come from a user entry or a dated reference tariff. Maintenance is entered separately. Simple payback is installed cost divided by annual avoided pumping costs less annual maintenance. There is no discounting.

## Can rescheduling replace storage?

The no-tank comparison keeps daily demand, duration and the AC inputs fixed. For each hour, take the smaller of actual simulated inflow and the required hourly irrigation rate. Sum those capped values separately for each of the 24 local clock hours. Each possible start time then selects a contiguous window of those sums, wrapping at midnight. Scale to 365 days as in the main model. This is exact for a tank of size zero. It would overstate reuse to average inflow across days before capping it. Ties retain the current start if it is one of the best. The comparison optimizes water overlap only. The user decides whether a different hour is practical.

The Liwa example yields 1,701 L/year of direct reuse at 05:00 and 1,752 L/year at 08:00. Even that best direct scenario needs about 11,403 L/year more from the well than the 05:00 plan with 200 L storage. The difference uses unrounded volumes.

## What the checks establish

[The report](reuse.csv) keeps the Liwa example inputs fixed across records. For the last two columns, select the smallest capacity reaching at least 95% of reuse with a 500 L tank on 2010–2021 weather. Start both tanks empty on 1 January 2022 and compare reuse through 2025. In Liwa, the chosen 200 L tank retained 95.3% of 500 L reuse. Across the nine records this ratio ranged from 95.3% to 98.0%. This is a retrospective split with one scenario, without field calibration or a preregistered trial.

**Personal tank check.** Evidence repeats this split for the current weather record, AC inputs and watering schedule. Its reference is the largest capacity in the displayed comparison, including the user’s custom sizes. Cold-start 2022–2025 reuse is shown in litres per 365 days and as a share of the reference. If only the largest passed on the early years, the two bars compare the next smaller size with that largest size. The check is omitted for fixed litres or zero reference reuse in either period. Plan uses all 16 years for its recommendation, so the two selections may differ. User-chosen inputs may reflect the full record. This retrospective check tests sensitivity to weather and cannot validate actual drain volumes.

**Local context.** The [EAD State of Environment report, pp. 94–95](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48) describes fresh groundwater around the Liwa Crescent and the role of over-abstraction in increasing salinity in some areas. The [2025 EAD annual report, pp. 98–99](https://www.ead.gov.ae/-/media/Project/EAD/EAD/English-EAD-Annual-Report-2025.pdf#page=50) describes a target of 22,000 well meters across the emirate. Thamad has no access to that system. It estimates pumping displacement only. It cannot estimate aquifer recovery or changes in salinity.

Four point checks compare the implementation against [PsychroLib 2.5.0](https://psychrometrics.github.io/psychrolib/api_docs.html). The [NOAA Global Hourly](https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database) check uses station 41216399999, FM-15, exact UTC hours, quality flag 1 for both temperature and dew point, one record per hour. On 3,808 matched hours from 30 January to 14 July 2019, modelled gross output averaged 7.18 L/h using gridded weather and 5.64 L/h using station weather. The mean absolute difference was 2.81 L/h. Both use the same model at reference airflow. This short coastal record cannot calibrate Liwa or establish field accuracy.

The meter log sums the lesser of delivered AC water and baseline minus trial well draw for each matched pair. Increases count against the total. User entries are unverified. A difference in well readings alone cannot prove causation.

## Follow the water

[The replay](../../src/components/thamad/WaterCycle.tsx) uses the same hourly water balance as the annual estimate. Each cycle ends when irrigation ends. A 05:00–07:00 schedule starts the plot at 07:00 the previous day. The first point is carried stock. Each following point includes flows in the hour just completed. The chart spans zero to the tank's capacity, with irrigation shaded. The bars accumulate AC and well contributions to the same demand. Direct reuse is the smaller of hourly collection and demand. Storage can contribute additional water from earlier hours. Water in the tank after watering carries forward.

The date is the local date of the last irrigation hour. Complete cycles are grouped by that month. The archive edges can leave an incomplete cycle, so the default replay contains 5,843 cycles. All 5,844 days contribute to annual results. We apply tank capacity and demand limits hour by hour **before** averaging. The mean tank level cannot by itself predict mean pumping. Surplus on one day cannot retrospectively cover a different day's shortage.

Low and high examples are individual weather sequences. Rank complete cycles within that month by total AC water delivered with storage, ascending, breaking ties by date. For N cycles select one-based ranks ceil(0.10 × N) and ceil(0.90 × N). These are examples of variability, not confidence bounds. Changing the plan can change the selected dates. The count of cycles requiring the well always refers to the entire month across the archive. A shortfall above 0.0000001 L counts as backup. All displayed totals use unrounded data and are rounded independently.

Zero tank plans preview two days of storage subject to the input limit, without changing the plan. Fixed drain mode has a single mean across complete cycles with no historical ranking. [Replay tests](../../tests/water-cycle.test.ts) check the July dates against an independent hourly loop, day boundaries, leap days, carry-over, spill and direct reuse.

## Is storage worth the extra cost?

[Cost calculation](../../src/model/budget.ts) · [Reproducible checks](../../tests/budget.test.ts)

**Whole system** compares the complete installation with continuing to use only the original supply (the well by default). **Tank upgrade** compares the chosen plan with directly routing condensate to the same irrigation line. Only the extra water, capital and annual upkeep enter the second calculation. The two quotes are stored separately. Check that the no-tank hour works for the plants and staff. The initial setting uses the best direct overlap. Choose a fixed start to compare a specific alternative.

Use the variable cost of pumping one cubic metre. An electricity component in AED/m³ equals the pump's metered kWh/m³ times the marginal AED/kWh. Include incremental conveyance, treatment and maintenance in the quote and ongoing costs. Costs that stay the same when the well runs less provide no saving.

For annual avoided pumping V in cubic metres, avoided cost P in AED/m³, annual upkeep U, quote Q and target H years:

- Net annual value = V × P − U.
- Budget limit = max(0, H × net annual value).
- Simple payback = Q / net annual value when both are positive.
- Required avoided cost = (Q / H + U) / V when V and Q are positive.

The lower collection scenario repeats both simulations at 75% of the original hourly inflow. The no-tank comparison hour stays fixed. The budget limit can change nonlinearly because overflow and demand cap usable water. Five years is an editable planning assumption. These calculations ignore financing, discounting, deterioration and future changes in price. The input zeros are placeholders. Check both quotes and local maintenance costs before relying on the comparison.

**Worked numerical check, using hypothetical costs only.** Reset to Liwa Village and choose Tank upgrade. At the best direct start (08:00), 8 AED/m³, 400 AED extra capital cost, zero extra upkeep and five years, the annual incremental volume is about 11.403 m³. The base budget limit is 456.12 AED. The lower-collection limit is 369.95 AED. The quote fits the first case only. These numbers illustrate a decision threshold and make no claim about UAE tariffs or equipment prices.

## Estimating delivery and comparing costs

The [setup helper](../../src/model/line.ts) estimates existing daily delivery for one landscape line. Irrigated area in m² times applied mm/day gives L/day. For identical drip emitters, multiply the count by flow in L/hour and daily runtime in hours. Applying the result copies a daily volume into the planner once. Recalculate after changing the schedule. Check pressure, actual flow and metered delivery. This does not determine planting suitability, water quality or crop requirements. [FAO guidance](https://www.fao.org/4/s2022e/s2022e07.htm) explains why climate, crop and growth stage matter.

[TAQA Distribution’s 2025 schedule](https://www.addc.ae/en-US/business/Pages/RatesAndTariffs2025.aspx) lists water at 3.13 AED/m³ for private non-commercial farms, 7.84 for commercial farms and 1.70 for purchased recycled water. Agricultural electricity is 4.5 fils/kWh. Use current account rates if different. For pump energy, multiply metered kWh/m³ by fils/kWh and divide by 100. A retail tariff applies only if reuse replaces that purchased supply. Never add it to avoided well costs.

Annual operating costs use a 365-day year. Subtract direct reuse from baseline demand for a tank upgrade, or use full demand for a whole installation. Multiply remaining m³ in each case by the same rate and add entered incremental upkeep to the proposed option. Installation is separate. Results use unrounded values before display, so rounded components can differ by one fils.

The [Abu Dhabi Department of Energy](https://doe.gov.ae/en/faqs) regulates water purchase and sale. No public government buyback tariff for surplus farm AC condensate was verified. Modelled overflow earns zero. No network connection or sale is assumed. Confirm any proposed arrangement with the regulator and utility.

### Surplus sale scenarios

[Calculator](../../src/model/surplus.ts) · [Checks](../../tests/surplus.test.ts). Cost → What could surplus water earn? uses only water that would otherwise overflow. The separate scenario assumes a buyer can use the water for approved landscape irrigation at the time it is available. Change the captured and sold percentage for losses, seasonal demand or a limited buyer. Do not count overflow sold and the same water used by a larger tank together.

The examples split the buyer's avoided marginal charge equally between buyer and seller. This is an illustrative negotiation assumption. No buyer, licence, bid or market rate is established. [TAQA business rates](https://www.addc.ae/en-US/business/Pages/RatesAndTariffs2025.aspx) provide the commercial, private farm and recycled supply comparisons. The highest of these four illustrative reference prices is the [2025 residential expat red band](https://www.addc.ae/en-US/residential/Pages/RatesAndTariffs2025.aspx) at 10.41 AED/m³. It applies only to displaced consumption above the allowance. A buyer with a cheaper alternative may have much less reason to pay. Use an actual offer when available.

- Gross revenue = annual overflow in litres × fraction captured and sold × sale price in AED/m³ ÷ 1,000.
- Net after entered costs = gross revenue less annual collection, testing, treatment, storage, permitting, transport and other selling costs. Enter annualised additional equipment costs as applicable. The break-even price rounds up to the next fils per m³.
- The base payback and groundwater results exclude all prospective sales. Check [DoE licensing](https://doe.gov.ae/en/faqs) and [non-drinking tanker source restrictions, section 8.3](https://www.doe.gov.ae/-/media/Project/DOE/Department-Of-Energy/Media-Center-Publications/Guidance-document/Guide-to-Tankering-Regulations-NonDrinking-Water.pdf#page=56) before considering any transaction.

### Reading the planner

The first screen divides the total delivered AC and well volumes by the number of days in the selected period. A daily drain input repeats across the year, so the seasonal buttons are hidden in that mode. The Examples comparison uses the selected weather record and the reference schedule. Its 100 L/day represents 25 emitters at 2 L/h for two hours. Each alternative changes one assumption, removing the tank, running AC only from 08:00 to 18:00, or doubling demand. These examples do not set crop irrigation requirements or a standard AC yield.

The payback example reuses the selected water balance and comparison schedule with hypothetical pumping costs of 8 AED/m³, zero additional upkeep and a five-year goal. The adjustable example quote starts at 400 AED. The closing balance equals annual savings after upkeep times the chosen years, less the one-time quote. Negative annual savings continue to accumulate as losses. Simple payback is undefined if annual savings are zero or negative.

# Thamad · Can a Liwa farm pump less groundwater?

[Open the live planner](https://ysf-05.github.io/thamad/?sky=night) · [Watch the captioned demo · 90 s](https://ysf-05.github.io/thamad/thamad-demo.mp4) · [Run the checks](#run-with-node-22) · [Three user reviews](#real-user-feedback) · [Changes since 15 December](README.md#changes-since-milestone-3)

**What we protect.** The [Environment Agency – Abu Dhabi](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48) identifies fresh groundwater around Liwa and links excessive abstraction to salinity pressure in some aquifers. A farm manager can test whether AC drain water could displace well withdrawals while supplying the same landscape irrigation line.

**The decision.** Try a different watering time, investigate a tank, or keep the current system. In the Liwa example, a 200 L tank could replace **13,155 of 36,500 L/year** of well water. That is a modelled 36% reduction on one line. The example still needs the well in winter.

## Reproduce the recording

Use a private browser window in English. Start with Liwa Village, 100 L/day, a 200 L tank and two hours of watering from 05:00. Leave the outdoor-air AC example at 1,000 m³/h, 80% collection and 24 h/day of availability. For a recirculating split unit, measure the drain and choose **I know the litres**. [Recording in this repository](public/thamad-demo.mp4) · [Arabic interface](docs/screenshots/arabic.jpg)

| Video | Try it yourself | Expected result |
| --- | --- | --- |
| 00:11 | Switch **July → January**. | Well demand rises from 27.6 to 98.1 L/day. |
| 00:22 | Open **Annual estimate**. Change **Tank size** to **0**, then **200**. Press Enter after each change. | Reuse rises from 1,701 to 13,155 L/year. The model counts what reaches the plants. It collects 14,331 L/year. |
| 00:43 | Open **Follow the water**. Keep July and select **High reuse → Low reuse**. Check the 200 L row, then press Escape. | The well supplies 0 L on one morning and 80.7 L on the other. [See the low case](docs/screenshots/replay.jpg) |
| 01:00 | Choose **Would the tank pay for itself? → Try a payback example**. Lower the quote from AED 400 to AED 300. | The lower-collection scenario changes from missing the five-year target to meeting it. [See the quote](docs/screenshots/payback.jpg) |
| 01:20 | Open [Meter log](https://ysf-05.github.io/thamad/field/). Leave it empty without readings. | A new browser has no recorded savings. The operator can compare similar days and export the entries. |

## What is real

| Evidence | Scope |
| --- | --- |
| Working software | The bilingual planner calculates in the browser. [Map](https://ysf-05.github.io/thamad/map/), [Evidence](https://ysf-05.github.io/thamad/proof/), scenario comparisons, the replay, print and CSV export work without a login. No hardware is required or claimed for this MVP. |
| Historical data | Nine archived ERA5 weather records feed the model. A [Delma station comparison](docs/proof/REUSE.md#reproduction) checks the weather inputs. Neither source measures the example AC drain. |
| Simulated results | The example equipment, water balance, projected pumping reduction, quotes and payback are scenarios. The app cannot certify water quality, aquifer recovery or installation savings. |
| Human evidence | Three people reviewed the interface. The meter log accepts manual readings and starts empty. No farm pilot, automated sensor feed or local partnership is claimed. |

## Why storage still needs backup

| Liwa model, 100 L delivered | Well without tank | Well with 200 L tank |
| --- | ---: | ---: |
| July high reuse, 25 July 2022 | 83.7 L | 0.0 L |
| July low reuse, 5 July 2015 | 99.9 L | 80.7 L |
| Mean of 496 July cycles | 89.8 L | 27.6 L |
| Mean of 495 January cycles | 100.0 L | 98.1 L |

These dates use historical weather with simulated equipment. The examples are the 90th and 10th percentiles of AC water delivered with storage. [Selection and rounding](docs/proof/REUSE.md#follow-the-water). The well is needed in 259 of the 496 July cycles. Keep backup available.

## Try to change the decision

Choose **Annual estimate → Would the tank pay for itself? → Try a payback example**. The hypothetical 400 AED tank pays back in 4.38 years at modelled collection and 5.41 years if collection falls 25%. Drag the quote to 300 AED to see both pass. The example leaves the stored costs untouched.

To reproduce the comparison in the main budget, close the example. For an illustrative calculation, enter 8 AED/m³ avoided cost, 400 AED extra installation and 0 AED extra upkeep. Keep five years and the best no-tank timing. A 400 AED quote is under the 456.12 AED limit. With 25% less collection, the limit drops to 369.95 AED. Change the quote to 300 AED and both scenarios pass. These are hypothetical inputs. The next useful step is to measure the drain and get local quotes. [Calculation and limitations](docs/proof/REUSE.md#is-storage-worth-the-extra-cost).

## What if the farm buys its water?

Reset the Liwa example. In setup, **Don’t know your daily litres? → Drip emitters** gives the same 100 L/day from 25 emitters at 2 L/hour for two hours. Under **Cost → Whole system → Cost basis**, select **Private farm water**. At the [2025 private non-commercial reference rate](https://www.addc.ae/en-US/business/Pages/RatesAndTariffs2025.aspx), the same simulated AC supply would avoid about **41.17 AED/year** in water charges before upkeep and installation. This assumes every reused litre replaces a billed litre. It is a separate scenario from reducing well withdrawals. Expand **What could surplus water earn?** to try a hypothetical sale. It has no effect on payback or groundwater savings. No buyer or resale arrangement is confirmed.

## Novelty and where to test it

[Existing calculators](https://www.buildinggreen.com/blog/revised-air-conditioner-condensate-calculator-available-buildinggreencom) estimate condensate. Thamad tests when it can displace pumping. Its contribution is to price the extra water a tank delivers after giving the no-tank alternative its best start time. Test this under **Cost → Tank upgrade**. The [hourly comparison](src/model/hourly.ts) checks all 24 starts by capping flow at hourly demand before grouping it by time of day. The [budget](src/model/budget.ts) keeps that selected hour fixed when testing lower collection.

- At 05:00 the model replaces 1,701 L/year directly and 13,155 L/year with storage. Optimising direct timing raises direct reuse to 1,752 L/year. The storage plan therefore has about 11,403 L/year of additional potential over the best direct alternative.
- The annual screen uses 16 complete years. The separate sizing test selects on 2010–2021 and evaluates on 2022–2025. The default 200 L tank retains 95.3% of the 500 L reference's reuse in that later period. This tests sizing robustness under other weather. It cannot verify a building's condensate output.
- A farm manager can compare a retrofit quote and upkeep against avoided pumping expense. A qualified operator must assess quality, treatment, plumbing separation and permitted use before any non-potable landscape trial.

## Data flow and structure

```mermaid
flowchart TD
  A["ERA5 by site · temperature and humidity"] --> B["Validate and pack 140,256 hours per site"]
  B --> C["Worker · outdoor-air coil and AC runtime"]
  D["Operator · daily drain litres and AC hours"] --> E["Spread measured total over run hours"]
  C --> F["One hourly inflow series"]
  E --> F
  F --> G["Hourly balance · draw, store, spill and top up"]
  H["Plan · demand, start, duration and tank"] --> G
  G --> I["Compare start times and tank sizes"]
  G --> J["Daily replay and seasonal totals"]
  I --> K["Cost and payback with operator prices"]
  L["Separate manual readings · before, after, AC delivered"] --> M["Local meter log and unverified CSV"]
```

Choose one inflow source. The manual meter log stays separate from both. Editing a plan cannot manufacture a field reading.

| Record | Structure and use |
| --- | --- |
| [Climate archive](data/era5/) | One compressed JSON file per weather site. Metadata includes start time, zone and elevation. Matching array indices in `temp10` and `rh` hold tenths of °C and whole percent relative humidity. |
| [Packed hours](scripts/pack.ts) | For 2010–2025 in UAE local time, two little-endian 16-bit header fields hold the last year and elevation. Each following 16-bit value is `temp10 × 101 + rh`. Invalid or missing hours fail packing. |
| [Worker request](src/lib/plan.worker.ts) | The site ID selects the cached weather file. The plan supplies daily litres, tank capacity, schedule and AC assumptions. With **I know the litres**, daily drain volume replaces the weather estimate. The worker returns a result tagged with its request key. |
| [Balance](src/model/hourly.ts) | The simulation starts with an empty tank and carries stock across days. Each hour the line takes the lesser of demand and available AC water. Remaining water fills storage up to capacity. Excess spills and the well covers unmet demand. Totals are annualised to 365 days. |
| [Meter readings](src/pages/Field.tsx) | Each site stores rows of `date, before, after, reused` locally. Volumes are litres. The [comparison](src/model/reuse.ts) caps the credited difference at delivered AC water and retains negative differences. Exports label entries `manual_unverified`. |

**A check you can do by hand.** Over two days the line needs 100 L each morning. Suppose the AC produces just 60 L at noon on day one. Without storage all 60 L spill, so the well supplies 200 L. With a 200 L tank the well supplies 100 L on day one and 40 L on day two. With no AC inflow both cases need 200 L. The [walkthrough tests](tests/demo.test.ts) include both timing and zero-collection checks.

## Technical notes

| Question | Implementation | Check |
| --- | --- | --- |
| What runs locally? | [Weather packer](scripts/pack.ts), [web worker](src/lib/plan.worker.ts), [hourly model](src/model/hourly.ts) | [Hourly tests](tests/hourly.test.ts), [nine-site CSV](docs/proof/reuse.csv) |
| Are timing and overflow accounted for? | [Water replay](src/components/thamad/WaterCycle.tsx) | [Cycle comparisons](tests/water-cycle.test.ts) |
| What affects the purchase decision? | [Budget](src/model/budget.ts), [payback example](src/components/thamad/Payback.tsx) | [Cost scenarios](tests/budget.test.ts), [surplus exclusions](tests/surplus.test.ts) |
| What would an operator verify? | [Meter log](src/pages/Field.tsx) | [Empty log](docs/screenshots/meter-log.jpg), [field-use limitations](docs/proof/REUSE.md#what-the-checks-establish) |

## Real user feedback

[Three anonymised accounts and retest prompts](docs/TESTING.md) document how people interpreted the planner. The first two prompted product changes. The third identified a remaining usability issue.

1. **Explain the purpose before setup.** A mobile reviewer changed irrigation inputs and wanted the connection to groundwater protection explained. Open **How Thamad works** and compare the two water sources. [Guide change](https://github.com/ysf-05/thamad/commit/4b37e92) · [Cost and volume helpers](https://github.com/ysf-05/thamad/commit/59a6e65).
2. **Make the investment decision understandable.** A reviewer recognised the continued dependence on the well, but needed comparisons and a payback explanation. Switch **July → January**, open **Compare examples**, then try the quote slider under **Cost**. [Seasonal comparison, examples and payback change](https://github.com/ysf-05/thamad/commit/cf7625f).
3. **Make the benefits easier to find.** The final reviewer found the planner useful but struggled to source AC data and locate the savings. The existing **I know the litres** option still requires a measured volume. A simpler layout and a clearer path for users without measurements remain proposals. No follow-up result is claimed.

## How a farm could verify the projection

The operator measures the drain, checks the irrigation line and obtains a local installation quote. A qualified operator must check water quality, plumbing and permitted use before a trial. Compare days with similar weather, irrigation demand and starting and ending tank levels. Record the actual well volumes and AC water delivered. Repeat the comparison and investigate any increase in pumping. [Field limits](docs/proof/REUSE.md#what-the-checks-establish) · [Testing protocol](docs/TESTING.md)

## Development and reproducibility

Claude and Codex assisted with development, documentation and testing. The planner uses the archived weather data and the equations linked above. It runs without an AI service.

### Run with Node 22

```sh
git clone https://github.com/ysf-05/thamad.git
cd thamad
npm ci
npm test -- tests/demo.test.ts --reporter=verbose
npm test
npm run verify:report
npm run dev
```

The focused command runs seven checks against the model, including the figures in the recording. The full suite runs them again with the other tests. The report check regenerates [all nine rows](docs/proof/reuse.csv) from the archived inputs and fails on a difference. No API key is needed. Open the local address Vite prints. For the Pages build use `BASE_PATH=/thamad/ npm run build`. Check [model tests](tests/hourly.test.ts) and [cycle tests](tests/water-cycle.test.ts) for numerical assertions.

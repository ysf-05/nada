# Thamad · Working proof

[Open the English and Arabic planner](https://ysf-05.github.io/thamad/) · [Three user reviews](#real-user-feedback) · [Model and sources](docs/proof/REUSE.md) · [Reproducible results](docs/proof/reuse.csv)

A Liwa farm manager has a well-fed landscape irrigation line beside an AC drain. Should the manager change watering time, investigate a tank or leave the system alone? Excess pumping threatens the [fresh groundwater around Liwa](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48). The outcome to check is a reduction in well withdrawals while the same line receives the same irrigation.

## One minute in the app

Start in a fresh window or reset the saved plan first. Liwa Village should show 100 L/day and 200 L storage. The [live planner](https://ysf-05.github.io/thamad/) runs without an account.

| Time | Action | Expected result |
| --- | --- | --- |
| 0–10 s | Select **July**, then **January**. | The same line needs 27.6 and 98.1 L/day from the well respectively. |
| 10–20 s | Select **Annual estimate**. | Of 14,331 L collected per year, 13,155 L reach the plants. The model counts only the delivered water towards reduced pumping. |
| 20–40 s | Open **Follow the water**. Keep July selected in the replay. Select **High reuse**, then **Low reuse**. Press Escape. | The same tank covers the first morning. The other still needs 80.7 L from the well. |
| 40–60 s | Select **Would the tank pay for itself? → Try a payback example**. Move the example quote from 400 to 300 AED. | A five-year target fails under reduced collection at 400 AED and passes at 300 AED. |

[Replay screenshot](docs/screenshots/replay.jpg) · [Payback screenshot](docs/screenshots/payback.jpg) · [Arabic interface](docs/screenshots/arabic.jpg) · [Complete walkthrough of the model](docs/proof/REUSE.md)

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

## What the software adds

[Existing calculators](https://www.buildinggreen.com/blog/revised-air-conditioner-condensate-calculator-available-buildinggreencom) estimate condensate. Thamad tests when it can displace pumping. The free scheduling alternative, tank sizing, weather variability and manual follow-up use one irrigation line as the unit of comparison.

- At 05:00 the model replaces 1,701 L/year directly and 13,155 L/year with storage. Optimising direct timing raises direct reuse to 1,752 L/year. The storage plan therefore has about 11,403 L/year of additional potential over the best direct alternative.
- The annual screen uses 16 complete years. The separate sizing test selects on 2010–2021 and evaluates on 2022–2025. The default 200 L tank retains 95.3% of the 500 L reference's reuse in that later period. This tests sizing robustness under other weather. It cannot verify a building's condensate output.
- A farm manager can compare a retrofit quote and upkeep against avoided pumping expense. A qualified operator must assess quality, treatment, plumbing separation and permitted use before any non-potable landscape trial.

## How the working system fits together

```text
2010–2025 hourly weather → local binary files → outdoor-air coil model ─┐
                                                                      ├─ choose one inflow
Measured daily drain volume → distribute over the entered AC hours ────┘
                                      ↓
               irrigation schedule + storage capacity
                                      ↓
          hourly balance → AC delivered, well draw, overflow, stock
                                      ↓
       schedule and tank comparisons → costs, replay and printed plan

Independent meter log → paired readings in this browser → CSV
```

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

## What is verified

The browser calculates, compares, exports and stores entries locally. Weather is historical reanalysis. The Delma comparison checks weather inputs only. AC performance, savings, costs and delivery are scenarios. No farm pilot, partnership, automatic meter feed or measured reduction is claimed. The [meter log](src/pages/Field.tsx) starts empty and labels exported entries as unverified. The [testing protocol](docs/TESTING.md) describes work still needed.

## Development and reproducibility

Claude and Codex assisted with development, documentation and testing. The planner uses the archived weather data and the equations linked above. It runs without an AI service.

### Run with Node 22

```sh
npm ci
npm test
npm run verify:report
npm run dev
```

The report check recalculates every published row and fails on a difference. Open the local address Vite prints. For the Pages build use `BASE_PATH=/thamad/ npm run build`. Check [model tests](tests/hourly.test.ts) and [cycle tests](tests/water-cycle.test.ts) for numerical assertions.

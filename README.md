# Thamad · ثمد

**How much well water could a farm’s AC replace?**

[Open Thamad](https://ysf-05.github.io/thamad/) · [Watch the 90-second demo](https://ysf-05.github.io/thamad/thamad-demo.mp4) · [Judge guide](JUDGES.md) · [Three user reviews](#real-user-feedback) · [Model and sources](docs/proof/REUSE.md) · [Nine-site results](docs/proof/reuse.csv)

Tatweer Edition 2 · Environment · Al Dhafra · English and Arabic

Thamad helps farm and property managers decide whether to change watering times, add a tank or keep their current setup. The goal is to protect groundwater while delivering the same amount of water to a landscape irrigation line.

[![Thamad showing the daily split between AC water and well water in Liwa](docs/screenshots/planner.jpg)](https://ysf-05.github.io/thamad/)

## Try the Liwa example

Open **Plan** in a private browser window. To restore the example in a saved session, open **Plan my irrigation** or **Edit my plan**, select **Reset** and return to the top.

1. **July → January.** For the same 100 L/day line, average well demand rises from 27.6 to 98.1 L/day. Keep a backup supply.
2. **Annual estimate → Follow the water.** Compare **High reuse** and **Low reuse** in July. The 200 L tank leaves 0 L and 80.7 L to pump on two different mornings. Close with Escape.
3. **Would the tank pay for itself? → Try a payback example.** Move the hypothetical quote from 400 to 300 AED. See how a 25% drop in collection changes the decision. The example does not overwrite saved prices.

| Liwa scenario | AC water delivered per year | Well water per year |
| --- | ---: | ---: |
| Well only | 0 L | 36,500 L |
| Direct reuse at 05:00 | 1,701 L | 34,799 L |
| Best direct start at 08:00 | 1,752 L | 34,748 L |
| 200 L tank at 05:00 | 13,155 L | 23,345 L |

**Modelled outcome.** A 200 L tank could reduce annual pumping by 36% against the well-only case. Its additional benefit over the best direct schedule is about 11,403 L/year. These estimates assume two hours of daily irrigation and an AC system available all day with 1,000 m³/h of outdoor air and 80% collection. Use measured drain volumes for a recirculating split unit. [Assumptions and limits](docs/proof/REUSE.md)

## One irrigation line in Liwa

The [Environment Agency – Abu Dhabi](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48) identifies fresh groundwater around the Liwa crescent and links excessive abstraction and poor irrigation practices to increasing salinity in some aquifers. A farm manager with an AC drain next to a well-fed landscape line needs to know how much pumping a retrofit might avoid.

[Condensate calculators already exist](https://www.buildinggreen.com/blog/revised-air-conditioner-condensate-calculator-available-buildinggreencom). Thamad looks at timing. Water collected at noon cannot replace a 05:00 well draw unless it survives in storage until the next watering. The planner compares timing and tank capacity, then gives the operator a way to check the result at the well.

## Explore the working app

| Feature | What to check |
| --- | --- |
| [Plan](https://ysf-05.github.io/thamad/) | Try **Compare examples** to isolate storage, AC runtime and demand. Under **Cost**, distinguish well pumping from purchased water. |
| [Map](https://ysf-05.github.io/thamad/map/) | Compare the same irrigation line across nine weather records. Select a location to open its plan. [Terrain sources](docs/map.md) |
| [Meter log](https://ysf-05.github.io/thamad/field/) | Compare well readings on similar days before and during reuse. Local entries are unverified. Export a CSV before clearing browser data. |
| [Evidence](https://ysf-05.github.io/thamad/proof/) | Inspect sensitivity to coil temperature, a station comparison at Delma and a tank sizing check on later weather. |

[Arabic view](docs/screenshots/arabic.jpg) · [Water replay](docs/screenshots/replay.jpg) · [Payback](docs/screenshots/payback.jpg) · [Map](docs/screenshots/map.jpg) · [Meter log](docs/screenshots/meter-log.jpg) · [Evidence](docs/screenshots/evidence.jpg)

## Real user feedback

Three people reviewed Thamad. Their feedback exposed a gap between understanding the water balance and knowing what to do next.

| Reviewer | What they found | Product response |
| --- | --- | --- |
| [1 · Mobile setup](docs/TESTING.md#participant-1--mobile-review) | The inputs appeared before the reason to reuse AC water was clear. They also wanted to compare costs. | Added a bilingual explanation of groundwater protection, a daily volume helper and separate comparisons for well pumping and purchased water. |
| [2 · Making a decision](docs/TESTING.md#participant-2--interpreting-a-plan) | They recognised that the well still supplied over 60% of demand, but needed reference cases and a clearer way to judge payback. | Added a seasonal preview, field explanations, comparison cases and a slider that tests the quote against lower collection. |
| [3 · Finding the benefits](docs/TESTING.md#participant-3--finding-the-benefits) | The planner was useful and easy to follow, but AC settings were hard to obtain and the cost and environmental results were easy to miss. They preferred a simpler white layout. | **Open finding.** Test a shorter first view with a clear route for unknown AC settings, litres of pumping avoided and a cost estimate when a rate is known. |

[Read the anonymised feedback and follow-up questions](docs/TESTING.md). The reviews describe software usability. The projected savings still require a farm trial.

## Changes since Milestone 3

This timeline uses the 15 December checkpoint as a date reference. The repository history begins on 17 December.

- **17 December** · [Archived hourly weather](https://github.com/ysf-05/thamad/commit/2664332) for Al Dhafra. Early collection prototypes are in the [archive](docs/archive/README.md).
- **19 December** · [Matched AC condensate to irrigation](https://github.com/ysf-05/thamad/commit/bc838b5) and [added a replay](https://github.com/ysf-05/thamad/commit/621a229) so operators can see when storage runs out.
- **19 December** · [Reworked the first visit and payback comparison](https://github.com/ysf-05/thamad/commit/cf7625f) after feedback. [Seven walkthrough checks](tests/demo.test.ts) reproduce the decision from the archived data and test what happens with no water or no storage.

## Before field use

A qualified operator must assess water quality, plumbing separation, treatment, permitted use and maintenance before use for non-potable landscaping. Keep backup supply available.

## Run locally

Use a current Node.js 22 LTS release and npm. Run the following commands from the repository root.

```sh
npm ci
npm test
npm run verify:report
npm run dev
```

Open the local URL printed by Vite. The app runs without a sign-in, external weather service, map tiles, hardware or a separate server. The location button is optional. Use **Print** under **Compare your options** to create the one-page plan.

The [deployment workflow](.github/workflows/deploy.yml) checks the tests and recalculates the nine-site report before publishing. For a production build at the GitHub Pages path, run `BASE_PATH=/thamad/ npm run build` in a POSIX shell. A root deployment uses `npm run build`.

[Hourly model](src/model/hourly.ts) · [Browser worker](src/lib/plan.worker.ts) · [Input archive](data/era5/) · [MIT licence](LICENSE) · [Earlier prototypes](docs/archive/README.md)

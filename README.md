# Thamad · ثمد

**How much well water could a farm’s AC replace?**

[Open the planner](https://ysf-05.github.io/thamad/) · [Judge guide](JUDGES.md) · [User feedback](#real-user-feedback) · [Reproduce the model](docs/proof/REUSE.md) · [Nine-site results](docs/proof/reuse.csv)

Tatweer Edition 2 · Environment · Al Dhafra · English and Arabic

![A Liwa landscape line with 100 litres of daily demand](docs/screenshots/reuse.jpg)

## One irrigation line in Liwa

The [Environment Agency – Abu Dhabi](https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48) identifies fresh groundwater around the Liwa crescent and links excessive abstraction and poor irrigation practices to increasing salinity in some aquifers. A farm manager with an AC drain next to a well-fed landscape line needs to know how much pumping a retrofit might avoid.

[Condensate calculators already exist](https://www.buildinggreen.com/blog/revised-air-conditioner-condensate-calculator-available-buildinggreencom). Thamad looks at timing. Water collected at noon cannot replace a 05:00 well draw unless it survives in storage until the next watering. The planner compares timing and tank capacity, then gives the operator a way to check the result at the well.

## Follow the water

Open **Plan → Follow the water**. Watch a 200 L tank fill before dawn. Compare **High reuse** and **Low reuse** in July. The same 100 L line needs 0 L and 80.7 L from the well in these two modelled cycles. Select **Monthly mean** to see the wider picture. [How we select the days](docs/proof/REUSE.md#follow-the-water).

## Try the example

1. On a fresh **Plan**, switch between July and January. **Compare examples** shows how one change shifts the amount drawn from the well. Choose **Plan my irrigation** to edit the line. Reset restores Liwa Village with a 100 L/day line, 05:00–07:00 watering, 1,000 m³/h outdoor air, all-day AC availability, 80% collection and a 200 L tank. Change these assumptions for your building. For split AC, enter the volume collected after losses to test a repeated daily scenario.
2. With no tank, only **1,701 L/year** meets demand during the watering hours. With 200 L of storage, potential annual reuse is **13,155 of 36,500 L**. The well supplies the remaining **23,345 L** across about 291 days. Figures are rounded independently.
3. Compare tank sizes and feasible start times. Select a row to change the plan. Under **Could timing replace a tank?**, preview any of 24 start hours without storage. In the example, even the best direct overlap (08:00) only replaces 1,752 L/year. The control matches water availability. Check that the time works for your planting and operations. Under **Cost**, compare a whole retrofit with continued well use, or an incremental tank quote with direct AC reuse. Check how much you could recover if collection fell by 25%. [Worked example](docs/proof/REUSE.md#is-storage-worth-the-extra-cost).
4. **Map** applies the same ventilated building and irrigation schedule to nine local weather records. **Evidence** shows sensitivity to coil conditions, a comparison with Delma airport observations and a tank-sizing test on 2022–2025 weather for your schedule. The test uses 2010–2021 weather to select the tank.
5. **Meter log** records well use and delivered AC water on comparable days. Entries are local to this browser and site. Export a CSV before clearing browser data.

## Real user feedback

Three people reviewed Thamad. Their feedback exposed a gap between understanding the water balance and knowing what to do next.

| Reviewer | What they found | Product response |
| --- | --- | --- |
| [1 · Mobile setup](docs/TESTING.md#participant-1--mobile-review) | The inputs appeared before the reason to reuse AC water was clear. They also wanted to compare costs. | Added a bilingual explanation of groundwater protection, a daily volume helper and separate comparisons for well pumping and purchased water. |
| [2 · Making a decision](docs/TESTING.md#participant-2--interpreting-a-plan) | They recognised that the well still supplied over 60% of demand, but needed reference cases and a clearer way to judge payback. | Added a seasonal preview, field explanations, comparison cases and a slider that tests the quote against lower collection. |
| [3 · Finding the benefits](docs/TESTING.md#participant-3--finding-the-benefits) | The planner was useful and easy to follow, but AC settings were hard to obtain and the cost and environmental results were easy to miss. They preferred a simpler white layout. | **Open finding.** Test a shorter first view with a clear route for unknown AC settings, litres of pumping avoided and a cost estimate when a rate is known. |

[Read the anonymised feedback and follow-up questions](docs/TESTING.md). The reviews describe software usability. The projected savings still require a farm trial.

## Before field use

A qualified operator must assess water quality, plumbing separation, treatment, permitted use and maintenance before use for non-potable landscaping. Keep backup supply available.

## Explore the landscape

Select the eye beside the sky controls to view the background. Tap the landscape to replay the wildlife, or use the sky buttons to change the time of day. Watch for the camel’s sunrise walk, ripples at the pool by day, a gazelle walking and turning toward birds at sunset, and the seated camel lowering its head to the sand at night. Reduced motion switches between still poses. Move the pointer or tap to bring back the controls. Close with × or Escape. The planner retains its inputs and scroll position.

The [map layer](docs/map.md) uses ESA WorldCover and Copernicus DEM. It highlights vegetation and the relief of the Liwa dunes. Plan → Print gives a one-page handout with the selected schedule, annual estimate, monthly balance and payback when costs are supplied.

## Run locally

Use Node 22 or later. Run `npm ci`, `npm test`, then `npm run dev`. For GitHub Pages run `BASE_PATH=/thamad/ npm run build`. The build packs the hourly archive, refreshes map defaults, optimizes images and generates direct entry pages. No external map tiles, weather API calls, hardware or sign-in are needed at runtime. The optional location button matches device coordinates locally.

[Hourly model](src/model/hourly.ts) · [Worker](src/lib/plan.worker.ts) · [Inputs](data/era5/) · [MIT](LICENSE)

The earlier hydrogel and machine experiments remain in the repository for reproducibility. Their screens, data products and sensor feeds are excluded from the deployed planner. Old links return to the plan or map.

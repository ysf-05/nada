# Reproducing the groundwater estimate

This is a retrospective scenario analysis, added after the original [machine and tray study](RULES.md). Its figures describe potential substitution under specified conditions. Real pumping, equipment performance, irrigation demand and user behaviour remain unverified.

## Water balance

Use Node 22 or later and run from the repository root.

```sh
npm ci
npm test
npx tsx scripts/reuse-report.ts > /tmp/thamad-reuse.csv
diff -u docs/proof/reuse.csv /tmp/thamad-reuse.csv
```

The report reads the same rounded daily series as the app. To regenerate the yield files and original study from the compressed ERA5 history, run `npm run yield`. Weather attribution is Copernicus C3S ERA5 via [Open-Meteo](https://open-meteo.com/en/docs/historical-weather-api), transformed into estimates by Thamad. The nine grids cover 1 January 2010 through 30 November 2026. Mezaira'a shares the Liwa Village series.

- The illustrative irrigation line requires 100 L/day from a well. Assume there is no previous reuse. Additional irrigation, substitution of piped water or existing reuse would invalidate a claim of equivalent well savings.
- Outdoor air passes at 1,000 m³/h, with 24-hour availability. The model counts cooling at 22 °C or warmer and uses the difference in humidity ratio against saturated air at 11 °C. Recovery after losses is an illustrative 80%. Change the example to match the site.
- Start empty. Meet the day's demand with stored and newly recovered water. Keep up to 200 L of surplus. Discard overflow and use the well for the gap. We assume same-day access, no evaporation or degradation and no intraday constraints. Missing days would interrupt storage. These files have complete coverage.
- Annual values are daily averages times 365. Backup days round up. The monthly CSV exports totals over all matching days, with sample counts. Zero storage still allows direct same-day use.
- The stress test reduces gross yield by 25% before recovery. This is a sensitivity exercise, separate from the coil-temperature scenarios. It is neither a confidence bound nor a calibration.
- Marginal well cost times useful cubic metres, less annual running costs, gives annual net benefit. Simple payback divides the installation quote by that benefit if positive. This excludes financing and asset replacement. A site may have no economic case even if reuse is technically possible.

## Check against station weather

[NOAA Global Hourly](https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database) provides measured air temperature and dew point at Delma Airport. Rebuild the [summary](../../src/model/delma-check.json) with the following commands.

```sh
curl -fL https://noaa-global-hourly-pds.s3.amazonaws.com/2019/41216399999.csv -o /tmp/omdl-2019.csv
npx tsx scripts/check-delma.ts /tmp/omdl-2019.csv
```

We selected 2019 for the denser hourly reports available in the station files examined. We keep one exact-hour FM-15 report per UTC hour, quality code 1 for both temperature and dew point, excluding missing values and dew points above air temperature. We derive relative humidity using the same saturation equation, match UTC to the grid's Gulf-time series and pass both sources through the same 11 °C, 1,000 m³/h coil model before collection losses.

| Matched sample, 30 January to 14 July 2019 | Result |
|---|---:|
| Matched hours | 3,808 |
| Mean absolute temperature difference | 2.40 °C |
| Mean absolute relative humidity difference | 14.93 percentage points |
| Model with grid inputs | 7.62 L/h |
| Model with station inputs | 5.98 L/h |
| Mean absolute difference in hourly model output | 2.97 L/h |

The two means differ by about 1.64 L/h. The absolute hourly differences are larger because positive and negative deviations cancel in the means. This is a partial-year input comparison at one island. Reanalysis can assimilate observations, so independence is not assured. Neither series measures collected water. Do not apply a correction factor to Liwa.

## From model to evidence

A qualified operator should confirm separate non-potable plumbing, water quality and local requirements before reuse. Compare equivalent days on the same line with similar weather, duty and starting and ending tank levels. Measure both sources. Per pair, the field log counts the smaller of the reduction in well use and the volume of AC water delivered. A rise in pumping counts negatively. Reporting requires context about unmatched demand, meter precision, and potential confounders. Manual entries remain unverified, are local to the browser and do not adjust model predictions.

# Archived machine and tray results

For the current AC irrigation planner see [the hourly model](REUSE.md) and [nine-site results](reuse.csv).

Made by `npm run yield` from `data/era5/`, following [RULES.md](RULES.md). All values are Modelled (ERA5 reanalysis + Thamad's models), mid case.

## Test 1: sizing a site that needs 100 L/day (GEN-M1 machines, 200 L tank), scored on held-out days

| Site | Test days | Output as share of rated | Plan | Machines | Days short | Days tank empty |
|---|---|---|---|---|---|---|
| al-mirfa | 1065 | 72.6% | Brochure | 1 | 14.7% | 3.8% |
| al-mirfa | 1065 | 72.6% | Average | 1 | 14.7% | 3.8% |
| al-mirfa | 1065 | 72.6% | Thamad P90 | 4 | 0.8% | 0% |
| al-mirfa | 1065 | 72.6% | Thamad storage (Test 3) | 43 | 0.2% | 0% |
| delma | 1065 | 88.8% | Brochure | 1 | 7% | 1.5% |
| delma | 1065 | 88.8% | Average | 1 | 7% | 1.5% |
| delma | 1065 | 88.8% | Thamad P90 | 3 | 0.6% | 0% |
| delma | 1065 | 88.8% | Thamad storage (Test 3) | 12 | 0% | 0% |
| ghayathi | 1065 | 54.9% | Brochure | 1 | 37.3% | 19.7% |
| ghayathi | 1065 | 54.9% | Average | 1 | 37.3% | 19.7% |
| ghayathi | 1065 | 54.9% | Thamad P90 | 82 | 1.9% | 0.1% |
| ghayathi | 1065 | 54.9% | Thamad storage (Test 3) | none enough | n/a | n/a |
| liwa-village | 1065 | 38.7% | Brochure | 1 | 58.3% | 44.7% |
| liwa-village | 1065 | 38.7% | Average | 2 | 35.3% | 18.8% |
| liwa-village | 1065 | 38.7% | Thamad P90 | none enough | n/a | n/a |
| liwa-village | 1065 | 38.7% | Thamad storage (Test 3) | none enough | n/a | n/a |
| madinat-zayed | 1065 | 58.1% | Brochure | 1 | 32.5% | 16.2% |
| madinat-zayed | 1065 | 58.1% | Average | 1 | 32.5% | 16.2% |
| madinat-zayed | 1065 | 58.1% | Thamad P90 | 21 | 1.4% | 0.1% |
| madinat-zayed | 1065 | 58.1% | Thamad storage (Test 3) | none enough | n/a | n/a |
| marawah | 1065 | 89% | Brochure | 1 | 6.4% | 0.3% |
| marawah | 1065 | 89% | Average | 1 | 6.4% | 0.3% |
| marawah | 1065 | 89% | Thamad P90 | 2 | 0.9% | 0% |
| marawah | 1065 | 89% | Thamad storage (Test 3) | 6 | 0.2% | 0% |
| ruwais | 1065 | 67.8% | Brochure | 1 | 21.4% | 8.7% |
| ruwais | 1065 | 67.8% | Average | 1 | 21.4% | 8.7% |
| ruwais | 1065 | 67.8% | Thamad P90 | 12 | 1.2% | 0% |
| ruwais | 1065 | 67.8% | Thamad storage (Test 3) | none enough | n/a | n/a |
| sila | 1065 | 75.4% | Brochure | 1 | 16% | 7.4% |
| sila | 1065 | 75.4% | Average | 1 | 16% | 7.4% |
| sila | 1065 | 75.4% | Thamad P90 | 11 | 1.6% | 0% |
| sila | 1065 | 75.4% | Thamad storage (Test 3) | none enough | n/a | n/a |
| tal-moreeb | 1065 | 40% | Brochure | 1 | 56.1% | 42% |
| tal-moreeb | 1065 | 40% | Average | 2 | 33.1% | 16.5% |
| tal-moreeb | 1065 | 40% | Thamad P90 | none enough | n/a | n/a |
| tal-moreeb | 1065 | 40% | Thamad storage (Test 3) | none enough | n/a | n/a |

Tal Moreeb and Liwa Village fall in the same ERA5 grid cell (23.00° N, 53.75° E). Their rows differ because Open-Meteo adjusts temperature for each site's own elevation (125 m and 179 m), not because the weather data differ.

## Test 2: forecasting vs a fixed 18:00 to 07:00 timer for a passive tray

"Thamad's rule" is the app's sunset-to-peak rule fed the real weather. "Best window" tries every open and close hour between 15:00 and 09:00 with the real weather: no schedule that opens and closes the tray once a night can beat it.

| Site | Nights | Thamad's rule: median gain | Thamad's rule: mean gain | Thamad's rule: gain in total water | Best window: median gain | Best window: gain in total water |
|---|---|---|---|---|---|---|
| al-mirfa | 6177 | -0.1% | 1.3% | 0.9% | 2.1% | 3.1% |
| delma | 6177 | -0.4% | 0.4% | 0.3% | 2.7% | 3.5% |
| ghayathi | 6177 | 0% | 1.7% | 1.2% | 2.4% | 3.5% |
| liwa-village | 6177 | -0.1% | 1.2% | 1.3% | 4.7% | 5.7% |
| madinat-zayed | 6177 | 0% | 2.2% | 1.4% | 2.3% | 3.6% |
| marawah | 6177 | -0.2% | 0.9% | 0.8% | 2.2% | 3.8% |
| ruwais | 6177 | 0% | 2% | 1.2% | 2.1% | 3.4% |
| sila | 6177 | 0.2% | 2% | 1.5% | 2.8% | 4.4% |
| tal-moreeb | 6177 | -0.1% | 1.2% | 1.3% | 4.7% | 5.6% |

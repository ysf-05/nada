# Proof: results

Made by `npm run yield` from `data/era5/`, following [RULES.md](RULES.md). All values are Modelled (ERA5 reanalysis + Nada's models), mid case.

## Test 1: sizing a site that needs 100 L/day (GEN-M1 machines, 200 L tank), scored on held-out days

| Site | Test days | Output as share of rated | Plan | Machines | Days short | Days tank empty |
|---|---|---|---|---|---|---|
| al-mirfa | 1065 | 111.6% | Brochure | 1 | 14.1% | 3.8% |
| al-mirfa | 1065 | 111.6% | Average | 1 | 14.1% | 3.8% |
| al-mirfa | 1065 | 111.6% | Nada P90 | 4 | 0.8% | 0% |
| al-mirfa | 1065 | 111.6% | Nada storage (Test 3) | 43 | 0.2% | 0% |
| delma | 1065 | 152.9% | Brochure | 1 | 7% | 1.5% |
| delma | 1065 | 152.9% | Average | 1 | 7% | 1.5% |
| delma | 1065 | 152.9% | Nada P90 | 3 | 0.6% | 0% |
| delma | 1065 | 152.9% | Nada storage (Test 3) | 12 | 0% | 0% |
| ghayathi | 1065 | 74.6% | Brochure | 1 | 35.6% | 19.6% |
| ghayathi | 1065 | 74.6% | Average | 1 | 35.6% | 19.6% |
| ghayathi | 1065 | 74.6% | Nada P90 | 82 | 1.9% | 0.1% |
| ghayathi | 1065 | 74.6% | Nada storage (Test 3) | none enough | n/a | n/a |
| liwa-village | 1065 | 45.6% | Brochure | 1 | 57% | 43.1% |
| liwa-village | 1065 | 45.6% | Average | 2 | 35.2% | 18.8% |
| liwa-village | 1065 | 45.6% | Nada P90 | none enough | n/a | n/a |
| liwa-village | 1065 | 45.6% | Nada storage (Test 3) | none enough | n/a | n/a |
| madinat-zayed | 1065 | 80.2% | Brochure | 1 | 31.3% | 16.1% |
| madinat-zayed | 1065 | 80.2% | Average | 1 | 31.3% | 16.1% |
| madinat-zayed | 1065 | 80.2% | Nada P90 | 21 | 1.4% | 0.1% |
| madinat-zayed | 1065 | 80.2% | Nada storage (Test 3) | none enough | n/a | n/a |
| marawah | 1065 | 150.1% | Brochure | 1 | 6.4% | 0.3% |
| marawah | 1065 | 150.1% | Average | 1 | 6.4% | 0.3% |
| marawah | 1065 | 150.1% | Nada P90 | 2 | 0.9% | 0% |
| marawah | 1065 | 150.1% | Nada storage (Test 3) | 6 | 0.2% | 0% |
| ruwais | 1065 | 99.7% | Brochure | 1 | 20.5% | 8.7% |
| ruwais | 1065 | 99.7% | Average | 1 | 20.5% | 8.7% |
| ruwais | 1065 | 99.7% | Nada P90 | 12 | 1.2% | 0% |
| ruwais | 1065 | 99.7% | Nada storage (Test 3) | none enough | n/a | n/a |
| sila | 1065 | 112.6% | Brochure | 1 | 15.9% | 7.4% |
| sila | 1065 | 112.6% | Average | 1 | 15.9% | 7.4% |
| sila | 1065 | 112.6% | Nada P90 | 11 | 1.6% | 0% |
| sila | 1065 | 112.6% | Nada storage (Test 3) | none enough | n/a | n/a |
| tal-moreeb | 1065 | 47.8% | Brochure | 1 | 54.6% | 40.3% |
| tal-moreeb | 1065 | 47.8% | Average | 2 | 33% | 16.5% |
| tal-moreeb | 1065 | 47.8% | Nada P90 | none enough | n/a | n/a |
| tal-moreeb | 1065 | 47.8% | Nada storage (Test 3) | none enough | n/a | n/a |

Tal Moreeb and Liwa Village fall in the same ERA5 grid cell (23.00° N, 53.75° E), so their rows can differ only through rounding in the stored data.

## Test 2: perfect forecast vs a fixed 18:00 to 07:00 timer for a passive tray

| Site | Nights | Median gain | Mean gain | Gain in total water |
|---|---|---|---|---|
| al-mirfa | 6177 | -0.1% | 1.3% | 0.9% |
| delma | 6177 | -0.4% | 0.4% | 0.3% |
| ghayathi | 6177 | 0% | 1.7% | 1.2% |
| liwa-village | 6177 | -0.1% | 1.2% | 1.3% |
| madinat-zayed | 6177 | 0% | 2.2% | 1.4% |
| marawah | 6177 | -0.2% | 0.9% | 0.8% |
| ruwais | 6177 | 0% | 2% | 1.2% |
| sila | 6177 | 0.2% | 2% | 1.5% |
| tal-moreeb | 6177 | -0.1% | 1.2% | 1.3% |

# Al Dhafra terrain layer

The [map](https://ysf-05.github.io/thamad/map/) uses a single local WebP with the same bounds as its interactive weather markers. Green indicates generalized tree cover, cropland and mangroves in 2021. The warm relief depicts elevation and shaded slopes. The coastal glow is a cartographic effect, without any water-depth meaning. The image has no role in calculating water volumes. Site markers are approximate town centres.

## Sources

- [ESA WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221), Zanaga et al. (2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.
- [Copernicus DEM GLO-90](https://registry.opendata.aws/copernicus-dem/), accessed 19 December 2026. Produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

## Rebuild

Install project dependencies and use a local cache outside Git. Download the four ESA tiles from the [public WorldCover bucket](https://esa-worldcover.org/en/data-access) and twelve Copernicus tiles. Run the following in Bash from the repository root.

```bash
cache=$(mktemp -d)
for lat in 21 24; do
  for lon in 051 054; do
    id="N${lat}E${lon}"
    curl -fsSL "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${id}_Map.tif" -o "$cache/$id.tif"
  done
done
for lat in 22 23 24; do
  for lon in 051 052 053 054; do
    id="Copernicus_DSM_COG_30_N${lat}_00_E${lon}_00_DEM"
    curl -fsSL "https://copernicus-dem-90m.s3.amazonaws.com/$id/$id.tif" -o "$cache/$id.tif"
  done
done
uv run --python 3.13 --with rasterio scripts/terrain/grid.py "$cache"
node scripts/terrain/render.mjs "$cache/grid.bin"
```

The map covers 51.35–54.25° E, 22.65–24.90° N. Each output cell averages 3 × 3 elevation samples and aggregates 30 × 30 land-cover samples. In this region the unclassified offshore gaps are treated as sea. The terrain renderer combines hillshade at several scales, elevation, surface water, built-up fraction and vegetation density. The small green clusters are emphasized at overview scale. Do not use their apparent size to estimate planted area or identify parcels.

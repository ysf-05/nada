// Source file (NOAA ISD, 2019, Delma airport). See docs/proof/REUSE.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { decodeClimate } from '../src/model/index'

const source = 'https://noaa-global-hourly-pds.s3.amazonaws.com/2019/41216399999.csv'
const text = readFileSync(process.argv[2], 'utf8')
import { coilYield, pressure, saturation } from '../src/model/hourly'
const file = JSON.parse(gunzipSync(readFileSync('data/era5/delma.json.gz')).toString())
const series = decodeClimate(file)
const pa = pressure(file.elevation)
const matched = new Map<string, number[]>()
const [header, ...lines] = text.trim().split(/\r?\n/)
const cells = (line: string) => line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((x) => x.replace(/^"|"$/g, ''))
const names = cells(header)
for (const line of lines) {
  const columns = cells(line)
  const field = (name: string) => columns[names.indexOf(name)]
  const utc = field('DATE')
  if (
    field('STATION') !== '41216399999' ||
    field('REPORT_TYPE') !== 'FM-15' ||
    !utc.endsWith(':00:00') ||
    matched.has(utc)
  )
    continue
  const [t, tq] = field('TMP').split(',')
  const [d, dq] = field('DEW').split(',')
  if (tq !== '1' || dq !== '1' || +t === 9999 || +d === 9999 || +d > +t) continue
  const i = (Date.parse(utc + 'Z') - series.start.getTime()) / 3600000
  const temp = series.temp[i],
    rh = series.rh[i]
  if (temp == null || rh == null) continue
  const observedRH = (100 * saturation(+d / 10)) / saturation(+t / 10)
  matched.set(utc, [
    temp - Number(t) / 10,
    rh - observedRH,
    coilYield(temp, rh, pa),
    coilYield(+t / 10, observedRH, pa),
  ])
}
if (!matched.size) throw Error('No matching hours')
const rows = [...matched.values()]
const mean = (fn: (r: number[]) => number) =>
  Number((rows.reduce((s, r) => s + fn(r), 0) / rows.length).toFixed(3))
const dates = [...matched.keys()].sort()
const result = {
  source,
  sha256: createHash('sha256').update(text).digest('hex'),
  hours: matched.size,
  firstUTC: dates[0],
  lastUTC: dates.at(-1),
  temperatureMAE: mean((x) => Math.abs(x[0])),
  humidityMAE: mean((x) => Math.abs(x[1])),
  gridLPH: mean((x) => x[2]),
  stationLPH: mean((x) => x[3]),
  outputMAE: mean((x) => Math.abs(x[2] - x[3])),
}
console.log(result)
writeFileSync('src/model/delma-check.json', JSON.stringify(result, null, 2) + '\n')

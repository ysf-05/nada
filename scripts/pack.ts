import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { pack, endYear, baseline, analyse } from '../src/model/hourly'
import { SITES } from '../src/lib/sites'
mkdirSync('public/hourly', { recursive: true })
const defaults: Record<string, number> = {}
for (const { id, climateId } of SITES) {
  if (id !== climateId) continue
  const file = JSON.parse(gunzipSync(readFileSync('data/era5/' + id + '.json.gz')).toString())
  if (file.site !== id) throw Error('Climate site mismatch')
  const raw = pack(file)
  defaults[id] = analyse(raw, baseline).used
  writeFileSync('public/hourly/' + id + '-' + endYear + '.bin', new Uint8Array(raw))
}

writeFileSync('src/model/default-map.json', JSON.stringify(defaults, null, 2) + '\n')

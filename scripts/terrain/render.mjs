// Bake the geographic grid once. No geodata or processing library on the client.
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
const raw = readFileSync(process.argv[2])
const data = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4)
const W = 1160,
  H = 900,
  N = W * H
if (data.length !== 4 * N) throw Error('Expected 4 channels at 400 samples per degree')
const clamp = (v, max = 1) => Math.min(max, Math.max(0, v))
const channel = (k) => Float32Array.from({ length: N }, (_, i) => data[4 * i + k])
function average(input, r, iterations = 1) {
  const work = new Float32Array(N)
  let result = input.slice()
  for (let i = 0; i < iterations; i++) {
    for (let y = 0; y < H; y++) {
      let sum = 0
      const at = (x) => result[y * W + clamp(x, W - 1)]
      for (let j = -r; j <= r; j++) sum += at(j)
      for (let x = 0; x < W; x++) {
        work[y * W + x] = sum / (2 * r + 1)
        sum += at(x + r + 1) - at(x - r)
      }
    }
    for (let x = 0; x < W; x++) {
      let sum = 0
      const at = (y) => work[clamp(y, H - 1) * W + x]
      for (let j = -r; j <= r; j++) sum += at(j)
      for (let y = 0; y < H; y++) {
        result[y * W + x] = sum / (2 * r + 1)
        sum += at(y + r + 1) - at(y - r)
      }
    }
  }
  return result
}
const height = channel(0),
  plants = channel(1),
  water = channel(2),
  town = channel(3)
const fine = average(height, 1),
  relief = average(height, 5, 2),
  region = average(height, 20, 2)
const green = average(plants, 2, 2),
  settlements = average(town, 1, 2)
const shore = average(water, 1, 2),
  tide = average(water, 6, 2),
  gulf = average(water, 26, 2)
const rgb = Buffer.alloc(N * 3)
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * clamp(f))
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = y * W + x
    const slope = (a, k) =>
      a[y * W + clamp(x + k, W - 1)] -
      a[y * W + clamp(x - k, W - 1)] +
      a[clamp(y + k, H - 1) * W + x] -
      a[clamp(y - k, H - 1) * W + x]
    let land = mix([239, 212, 162], [211, 144, 93], (region[i] + fine[i]) / 180)
    land = mix(land, [180, 99, 64], (region[i] - 80) / 190)
    const shade =
      25 * Math.tanh(slope(fine, 1) / 22) +
      15 * Math.tanh(slope(relief, 4) / 16) +
      8 * Math.tanh(slope(region, 10) / 24)
    land = land.map((v) => v + shade)
    land = mix(land, [248, 221, 171], shore[i] * 1.7)
    land = mix(land, [138, 100, 83], settlements[i] * 1.8)
    // A soft boundary keeps small stands of trees visible at overview scale.
    land = mix(land, [140, 165, 86], (green[i] - 0.009) * 10)
    land = mix(land, [41, 106, 75], plants[i] * 1.7 + green[i] * 0.95)
    let sea = mix([23, 69, 88], [48, 122, 133], (1 - gulf[i]) * 2.6)
    sea = mix(sea, [108, 178, 166], (1 - tide[i]) * 2.2)
    sea = mix(sea, [224, 232, 192], (1 - shore[i]) * 1.8)
    const color = mix(land, sea, water[i])
    for (let k = 0; k < 3; k++) rgb[3 * i + k] = Math.round(clamp(color[k], 255))
  }
await sharp(rgb, { raw: { width: W, height: H, channels: 3 } })
  .resize(W, 984, { fit: 'fill' })
  .webp({ quality: 88, effort: 6 })
  .toFile('src/lib/dhafra.webp')

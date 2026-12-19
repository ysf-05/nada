// Turns the sky paintings (public/scenes/*.jpg) and wildlife frames (public/wildlife/*.png)
// into small WebP copies under public/opt/. The originals stay the source of truth: replace a
// PNG or JPG and the next `npm run dev` or `npm run build` regenerates its WebP.
import { mkdir, readdir, stat } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..', 'public')
const out = path.join(root, 'opt')
// Small matching crops are inlined by Vite, so a cold sky switch can paint
// immediately even if the full WebP is still in flight.
const previews = path.resolve(import.meta.dirname, '../src/components/sky/previews')

// Scenes cover the viewport, so they get a few widths for srcset. Wildlife is drawn at most
// 250 CSS px wide, so 720 px covers a 3x phone screen with room to spare.
export const SCENE_WIDTHS = [960, 1440, 2048]
const WILDLIFE_WIDTH = 720

async function fresh(src, dst) {
  try { return (await stat(dst)).mtimeMs >= (await stat(src)).mtimeMs } catch { return false }
}

async function run() {
  const jobs = []
  await mkdir(previews, { recursive: true })
  await mkdir(path.join(out, 'scenes'), { recursive: true })
  await mkdir(path.join(out, 'wildlife'), { recursive: true })

  for (const f of await readdir(path.join(root, 'scenes'))) {
    if (!/\.(jpe?g|png)$/i.test(f)) continue
    const src = path.join(root, 'scenes', f)
    const name = f.replace(/\.\w+$/, '')
    const preview = path.join(previews, name + '.webp')
    jobs.push([src, preview, () => sharp(src).resize(384).webp({ quality: 62, effort: 5 }).toFile(preview)])
    for (const w of SCENE_WIDTHS) {
      const dst = path.join(out, 'scenes', `${name}-${w}.webp`)
      jobs.push([src, dst, () => sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(dst)])
    }
  }
  for (const f of await readdir(path.join(root, 'wildlife'))) {
    if (!/\.png$/i.test(f)) continue
    const src = path.join(root, 'wildlife', f)
    const preview = path.join(previews, f.replace(/\.png$/i, '.webp'))
    jobs.push([src, preview, () => sharp(src).resize(128).webp({ quality: 36, alphaQuality: 32, effort: 5 }).toFile(preview)])
    const dst = path.join(out, 'wildlife', f.replace(/\.png$/i, '.webp'))
    jobs.push([src, dst, () => sharp(src).resize({ width: WILDLIFE_WIDTH, withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92, effort: 5 }).toFile(dst)])
  }

  let made = 0
  await Promise.all(jobs.map(async ([src, dst, make]) => { if (!(await fresh(src, dst))) { await make(); made++ } }))
  console.log(`optimize-images: ${made} written, ${jobs.length - made} up to date`)
}

let sharp
try { sharp = (await import('sharp')).default } catch (e) {
  console.warn(`optimize-images: sharp is not installed (${e.message}); run npm install`)
  process.exit(process.env.CI ? 1 : 0)
}
await run()

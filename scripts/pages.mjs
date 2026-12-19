// GitHub Pages otherwise serves deep links as HTTP 404, including links shared for review.
import { copyFileSync, mkdirSync, rmSync } from 'node:fs'
for (const route of [
  'map',
  'field',
  'yield',
  'plan',
  'hidden-water',
  'certificate',
  'proof',
  'tonight',
  'coach',
  'measure',
  'tray',
  'observatory',
  'network',
  'kit',
  'method',
]) {
  mkdirSync('dist/' + route, { recursive: true })
  copyFileSync('dist/index.html', 'dist/' + route + '/index.html')
}

for (const font of [
  '@fontsource-variable/plus-jakarta-sans',
  '@fontsource-variable/cormorant-garamond',
  '@fontsource/ibm-plex-sans-arabic',
  '@fontsource/amiri',
]) {
  copyFileSync('node_modules/' + font + '/LICENSE', 'dist/' + font.split('/')[1] + '-LICENSE.txt')
}
copyFileSync('docs/proof/reuse.csv', 'dist/tank-check.csv')

// Only ship the optimized scenes and current planner data.
for (const folder of ['data', 'scenes', 'wildlife']) rmSync('dist/' + folder, { recursive: true, force: true })

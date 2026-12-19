// Run the ordinary report generator so local and CI checks cover the same path.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const file = 'docs/proof/reuse.csv'
const normalize = (s) => s.replaceAll('\r\n', '\n').trimEnd().split('\n')
const expected = normalize(readFileSync(file, 'utf8'))
const current = normalize(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/reuse-report.ts'], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
}))
if (current.length !== 10 || new Set(current.slice(1).map((row) => row.split(',')[0])).size !== 9) {
  throw new Error('Expected nine unique weather records')
}
for (let i = 0; i < Math.max(expected.length, current.length); i++) {
  if (expected[i] !== current[i]) {
    throw new Error(
      `${file} differs on line ${i + 1}\nPublished: ${expected[i]}\nComputed:  ${current[i]}\nReview the inputs and model before updating the report.`,
    )
  }
}
console.log('Verified all nine weather records against ' + file)

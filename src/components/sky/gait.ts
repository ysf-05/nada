// All coordinates use the paintings' 720-unit square. Timing is illustrative.
// Dromedaries walk in lateral pairs, hind pad just ahead in phase. Gazelles
// have a more separated, four-beat walk. The two sides alternate half a cycle apart.
export const gait = {
  sunrise: { direction: -1, stride: 294, stance: 0.65, lead: 0.115, cycles: 4, duration: 7440 },
  sunset: { direction: 1, stride: 255, stance: 0.7, lead: 0.2, cycles: 2, duration: 3130 },
} as const
export type Walk = keyof typeof gait

function offset(walk: Walk, leg: number) {
  return (leg < 2 ? 0.5 : 0) + (leg % 2 ? gait[walk].lead : 0)
}

export function foot(walk: Walk, cycle: number, leg: number) {
  const { direction, stride, stance } = gait[walk]
  const hind = leg % 2 === 1
  const far = leg < 2
  const camel = walk === 'sunrise'
  const phase = ((cycle % 1) + offset(walk, leg)) % 1
  const swing = Math.max(0, (phase - stance) / (1 - stance))
  const lift = Math.sin(Math.PI * swing) ** 2
  const center = camel ? (hind ? 535 : 330) : hind ? 201 : 412
  // A smoothstep swing returns the foot one full stride. On the ground
  // body travel and local foot travel cancel, even during acceleration.
  const x = center + direction * stride * (stance / 2 - phase + swing * swing * (3 - 2 * swing))
  const y = (camel ? 638 : 660) - (far ? 9 : 0) - (camel ? 33 : 27) * lift
  return { x, y, lift, hind, far, center, swing }
}

// Leave each print at the last planted position. Compute the entire trail
// in sand coordinates so missed frames never shift, double or skip a print.
export function trail(walk: Walk, cycles: number) {
  const { stance, direction, stride } = gait[walk]
  return Array.from({ length: 4 * cycles }, (_, i) => {
    const leg = i % 4
    const release = Math.floor(i / 4) + stance - offset(walk, leg)
    const { x, y } = foot(walk, release, leg)
    return { leg, release, x: x + direction * stride * release, y }
  }).sort((a, b) => a.release - b.release)
}

// Taper from the body into the knee or hock and then into the fetlock.
// In stance the foreleg is nearly straight. Flexion belongs to the swing,
// not the midpoint of the load-bearing leg.
export function limb(walk: Walk, cycle: number, bob: number, index: number) {
  const { x, y, center, hind, lift, swing } = foot(walk, cycle, index)
  const camel = walk === 'sunrise'
  const dir = gait[walk].direction
  const travel = x - center
  const upper = camel ? (hind ? 526 : 339) : hind ? 211 : 413
  const rootY = (camel ? 332 : 383) + bob
  const kneeY = (camel ? 476 : 520) + bob * 0.5 - lift * (camel ? 26 : 17)
  const kneeX =
    upper + travel * 0.46 + dir * (hind ? -(camel ? 28 : 31) : 3) + dir * (hind ? -12 : camel ? 36 : 24) * lift
  const width = camel ? 15 : 10
  const ankle = camel ? 11 : 7
  const thigh = camel ? (hind ? 47 : 38) : hind ? 44 : 24
  const ankleY = y - (camel ? 34 : 26)
  const ankleX = x - dir * (camel ? 3 : 6)
  const thighX = upper + travel * 0.14 + (hind ? dir * (camel ? 29 : 24) : 0)
  const thighY = rootY + (camel ? 67 : 55)
  const shinX = kneeX + (ankleX - kneeX) * 0.6
  const shinY = kneeY + (ankleY - kneeY) * 0.6
  const heel = camel ? 16 : 10
  const toe = camel ? 39 : 18
  const roll = lift * (camel ? 15 : 10) * (1 - swing)
  // Build each leg in forward-facing coordinates, including a broad camel pad
  // or a narrow gazelle hoof. Both meet the same ground plane as the shadow.
  const f = (n: number) => n.toFixed(1)
  const pt = (cx: number, cy: number, offset: number) => f(cx + dir * offset) + ' ' + f(cy)
  return [
    'M',
    pt(upper, rootY, thigh),
    'Q',
    pt(thighX, thighY, thigh * 0.88),
    pt(kneeX, kneeY - 12, width),
    'Q',
    pt(kneeX, kneeY, width + 5),
    pt(kneeX, kneeY + 12, width - 1),
    'Q',
    pt(shinX, shinY, ankle - 1),
    pt(ankleX, ankleY, ankle),
    'Q',
    pt(x, y - 17, ankle + 1),
    pt(x, y - 12 + roll, toe - 6),
    'Q',
    pt(x, y - 8 + roll, toe + 5),
    pt(x, y + roll, toe - 1),
    'L',
    pt(x, y, -heel + 4),
    'Q',
    pt(x, y, -heel - 4),
    pt(ankleX, ankleY, -ankle),
    'Q',
    pt(shinX, shinY, -ankle + 1),
    pt(kneeX, kneeY + 12, -width + 1),
    'Q',
    pt(kneeX, kneeY, -width - 5),
    pt(kneeX, kneeY - 12, -width),
    'Q',
    pt(thighX, thighY, -thigh * 0.65),
    pt(upper, rootY, -thigh),
    'Z',
  ].join(' ')
}

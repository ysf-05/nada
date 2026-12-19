// All points use the painting's 720-unit square. Move the skull as a rigid
// contour. The two edges of the neck connect it to a stationary shoulder.
function smooth(t: number) {
  const p = Math.min(1, Math.max(0, t))
  return p * p * (3 - 2 * p)
}

export function headPose(phase: 'day' | 'night' | 'sunset', t: number, viewing: boolean) {
  if (!viewing) {
    const rest = Math.sin(Math.PI * t) ** 2
    if (phase === 'sunset') return 0.46 * rest
    if (phase === 'night') return 1 - 0.18 * rest
    return smooth((t - 0.12) / 0.76)
  }
  if (phase === 'sunset') return smooth((t - 0.55) / 0.15) - smooth((t - 0.8) / 0.2)
  if (phase === 'night') return smooth((t - 0.08) / 0.9)
  // A sip holds at the waterline for the entire ripple sequence.
  return smooth(t / 0.285) - smooth((t - 0.76) / 0.24)
}

export function camelNeck(day: boolean, p: number) {
  const arc = Math.sin(Math.PI * p)
  const x = day ? 175 - 24 * p - 63 * arc : 558 + 16 * p + 34 * arc
  const y = day ? 165 + 322 * p : 258 + 197 * p
  const tilt = ((day ? -62 * p : 4 * p + 13 * arc) * Math.PI) / 180
  const cos = Math.cos(tilt),
    sin = Math.sin(tilt)
  const pt = (u: number, v: number) =>
    (x + u * cos - v * sin).toFixed(2) + ' ' + (y + u * sin + v * cos).toFixed(2)

  if (day) {
    const back = `M305 193 C${270 - 18 * p} ${236 + 26 * p} ${269 - 74 * p - 55 * arc} ${294 + 110 * p} ${pt(38, 10)}
      Q${pt(46, 1)} ${pt(31, -10)} Q${pt(44, -29)} ${pt(31, -43)}
      Q${pt(20, -39)} ${pt(18, -31)}
      Q${pt(-8, -49)} ${pt(-28, -40)} L${pt(-38, -44)} ${pt(-38, -29)}
      Q${pt(-51, -21)} ${pt(-69, -16)} Q${pt(-90, -12)} ${pt(-89, 23)}`
    const outline =
      back +
      ` Q${pt(-88, 40)} ${pt(-62, 36)}
      Q${pt(-42, 31)} ${pt(-33, 43)}
      C${pt(-17, 90)} ${194 + 48 * p - 37 * arc} ${337 + 147 * p} 283 334 L320 316 320 208Z`
    return { outline, back }
  }
  const back = `M392 298 C${424 + 6 * p} ${332 + 28 * p} ${451 + 38 * p} ${413 + 14 * p} ${pt(-57, -5)}
    L${pt(-61, -7)} ${pt(-51, -16)}
    Q${pt(-64, -42)} ${pt(-53, -47)} L${pt(-34, -39)}
    Q${pt(-16, -58)} ${pt(21, -47)}
    Q${pt(32, -62)} ${pt(36, -56)} L${pt(43, -33)}
    Q${pt(67, -22)} ${pt(89, 14)}
    Q${pt(113, 54)} ${pt(98, 65)}`
  const outline =
    back +
    ` Q${pt(88, 76)} ${pt(68, 68)}
    Q${pt(39, 55)} ${pt(15, 77)}
    C${544 + 38 * arc} ${417 + 116 * p} ${498 + 22 * p} ${457 + 62 * p} 430 ${450 + 54 * p} L377 440 378 324Z`
  return { outline, back }
}

import type { Phase } from './Sky'
import './dunes.css'

// Cut tiny leaf and twig shapes into a single path per colour. Keeping
// them deterministic avoids shimmer when a scene is replayed or resized.
function foliage() {
  let seed = 13
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const leaves = ['', '', '']
  const crowns = [
    [28, 46, 24, 14],
    [54, 32, 24, 19],
    [88, 24, 25, 19],
    [110, 41, 33, 15],
    [70, 48, 29, 14],
    [136, 51, 19, 13],
  ]
  for (const [x, y, w, h] of crowns) {
    for (let i = 0; i < 135; i++) {
      const t = random() * Math.PI * 2
      const r = Math.sqrt(random())
      const u = Math.round(w * r * Math.cos(t))
      const v = Math.round(h * r * Math.sin(t))
      const dx = Math.round(random() * 12 - 6)
      const dy = Math.round(3 + random() * 7)
      const layer = u - v > 10 && random() < 0.5 ? 2 : i % 2
      leaves[layer] += `M${x + u} ${y + v}q${dx - 4} 2 ${dx} ${dy}q3 -4 0 -${dy}`
    }
  }
  return leaves
}
const [shade, mid, sun] = foliage()
function Ghaf() {
  return (
    <svg className="ghaf" viewBox="0 0 160 120" fill="currentColor">
      <path opacity=".42" d="M0 119L74 107 115 111 68 114 42 119 57 114Z" />
      <path d="M68 112Q83 108 75 80L61 66 38 58 19 69 36 57 21 45 40 56 60 62 43 38 35 38 45 36 70 65 79 71 70 45 57 25 74 42 82 25 77 48 83 69 99 55 90 29 102 50 122 35 105 54 126 53 144 48 127 56 102 57 85 76 82 95Q81 109 97 112Z" />
      <path
        stroke="currentColor"
        fill="none"
        strokeWidth="1.6"
        d="M48 59L33 48 29 54M56 56L53 35 68 21M69 42L53 39 48 25M107 55L119 46 129 46M119 55L138 62 141 69M77 47L89 39 92 18"
      />
      <path d={shade} opacity=".8" />
      <path d={mid} opacity=".62" />
      <path d={sun} fill="var(--lit)" opacity=".57" />
    </svg>
  )
}

// Low clumps of perennial dune grass, with the stems anchored at the root.
function Tussock({ small = false }: { small?: boolean }) {
  return (
    <svg className={small ? 'tussock minor-grass' : 'tussock'} viewBox="0 0 150 88" fill="currentColor">
      <path opacity=".55" d="M0 86Q60 78 76 77L121 81 51 83 32 86 45 82Z" />
      <g className="stems">
        <path
          stroke="currentColor"
          strokeWidth="1.35"
          fill="none"
          d="M70 79Q62 32 8 34M80 80Q100 35 148 40M74 78Q84 21 68 8M65 79Q39 51 21 62M74 74Q48 29 39 30M88 79Q103 57 151 67M77 81Q64 24 83 13M69 76Q44 34 32 41M89 79Q101 32 128 28"
        />
        <path
          stroke="var(--lit)"
          opacity=".6"
          strokeWidth=".9"
          fill="none"
          d="M50 81Q26 66 1 72M80 80Q89 40 137 50M73 81Q50 35 14 45M67 79Q37 44 17 57M79 68Q100 40 94 25M83 79Q122 53 139 62M83 78Q97 53 116 53M66 75Q44 22 34 29M62 74Q73 31 42 19"
        />
        <path
          opacity=".8"
          d="M66 80Q46 63 17 68Q40 60 58 70Q35 45 11 47Q28 42 56 61L27 29 57 56Q54 30 30 20Q52 23 62 51L59 9 69 46 72 28 75 66 85 12 83 52Q90 25 109 19Q91 34 88 54L113 33 91 61Q114 38 145 52Q111 44 91 71L127 59 93 75 140 71 90 80Z"
        />
        <path d="M57 81L21 75 61 77Q46 52 24 50Q55 54 67 74L45 33 67 60 64 27 74 67 81 36 79 69Q94 47 128 41Q98 53 90 69L121 52 91 75 119 70 84 82Z" />
        <path
          d="M74 78Q62 31 55 18M66 79Q52 48 26 37M78 74Q82 21 97 11M83 78Q101 45 123 34M78 62L74 11"
          fill="none"
          stroke="var(--lit)"
          strokeWidth="1.5"
        />
        <path
          opacity=".78"
          fill="var(--lit)"
          d="M59 27Q45 12 49 4L55 13 54 8 60 20ZM75 22L70 10 73 2 76 11ZM92 18Q98 2 107 3L100 11 108 9 94 18ZM36 43Q21 40 17 29L30 36 28 30ZM115 42L122 31 138 27 127 34 133 34Z"
        />
      </g>
    </svg>
  )
}

// The head and horns follow the neck around the shoulder. The body and
// four hooves stay planted on the moonlit ridge during the grazing pass.
function Oryx() {
  return (
    <svg className="oryx" viewBox="0 0 166 140" fill="currentColor">
      <path opacity=".48" d="M0 139L56 129 145 130 108 134Z" />
      <path
        fill="#132234"
        d="M62 82L66 103 62 125 56 131H66L72 105 81 84M110 77L107 93 119 108 110 126 105 131H114L124 107 126 82"
      />
      <path className="oryx-tail" d="M136 65Q149 67 147 84T154 105Q143 105 143 93Q146 70 136 70" />
      <path d="M53 62Q65 52 83 58Q99 63 119 60Q141 57 143 73L135 88 131 95 140 105 139 127 141 131 131 131 135 125 134 108 118 96 113 87Q90 94 72 89L62 103 60 127 61 131 51 131 56 125 56 104 53 94Q43 78 53 62Z" />
      <path
        fill="#7292a0"
        d="M56 61Q69 52 84 57Q99 62 118 59Q139 56 143 72Q137 59 119 61Q106 65 82 59Q70 56 56 61"
      />
      <g className="oryx-neck">
        <path d="M68 58Q51 56 40 46L31 45Q24 46 23 53L9 71Q8 77 17 77L34 65Q45 84 58 86L68 78Z" />
        <path d="M26 49L79 -8Q56 24 31 52L94 -4Q59 32 33 53L50 48Q45 56 32 56Z" />
        <path fill="#7898a6" d="M41 46L62 57 52 55Z M34 47L92 -3 36 48Z" />
      </g>
    </svg>
  )
}

function Glider() {
  return (
    <svg className="glider" viewBox="0 0 120 70" fill="currentColor">
      <path d="M52 36Q59 26 66 36L64 46 71 54 52 54 57 46Z" />
      <path
        className="flight-wing"
        d="M59 35Q45 21 28 21Q15 18 1 9L10 21 5 19 21 30 16 29Q30 34 41 33L56 45Z"
      />
      <path
        className="flight-wing"
        d="M60 35Q75 20 92 21Q105 18 119 9L110 21 115 19 99 30 104 29Q90 34 79 33L63 45Z"
      />
    </svg>
  )
}

export function DuneLife({ phase, still }: { phase: Phase; still: boolean }) {
  return (
    <div className={'dune-life dunes-' + phase}>
      <Ghaf />
      <Tussock />
      <Tussock small />
      {phase === 'night' && <Oryx />}
      {phase === 'day' && !still && <Glider />}
    </div>
  )
}

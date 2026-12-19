import { useEffect, useRef, useState } from 'react'
import { CirclePlay, Pause, Play, RotateCcw, X } from 'lucide-react'
import { clock, usePlan } from '@/lib/planner'
import { startYear, endYear, type Analysis, type Plan } from '@/model/hourly'
import './water-cycle.css'

type Cycles = Analysis['cycles']
type Props = { cycles: Cycles; plan: Plan; place: string }

export function WaterCycle(props: Props) {
  const [open, setOpen] = useState(false)
  const { tr, p } = usePlan()
  return (
    <>
      <button
        className="cycle-open"
        data-testid="water-cycle"
        disabled={p !== props.plan}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <CirclePlay size={18} />
        {tr('Follow the water', 'تتبّع مسار المياه')}
      </button>
      {open && <Replay {...props} dismiss={() => setOpen(false)} />}
    </>
  )
}

function Replay({ cycles, plan, place, dismiss }: Props & { dismiss: () => void }) {
  const { tr, n, L, lang } = usePlan()
  const dialog = useRef<HTMLDialogElement>(null)
  const [month, setMonth] = useState(6)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [step, setStep] = useState(playing ? 0 : 24)
  const { tank, start } = cycles
  const [mode, setMode] = useState<'average' | 'low' | 'high'>('average')
  const current = cycles.months[plan.measured ? 0 : month]
  const { count, backup } = current
  const example = mode === 'average' ? null : current[mode]
  const frames = example?.frames ?? current.frames
  const frame = frames[step]
  const time = clock(start + step)
  const series = frames.map((f, i) => i * 20 + ',' + 72 * (1 - f.stored / tank)).join(' ')
  const monthName = new Date(2025, month, 1).toLocaleString(lang, { month: 'long' })
  const watering = 24 - plan.duration
  const format = (v: number) => (v > 0.000001 && v < 0.05 ? '<0.1' : n(Math.max(0, v), v >= 1000 ? 0 : 1))
  const litres = (v: number) => (
    <bdi>
      <bdi dir="ltr">{format(v)}</bdi> {L}
    </bdi>
  )
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(
      () => {
        setStep(step + 1)
        if (step === 23) setPlaying(false)
      },
      step === watering ? 1400 : step > watering ? 900 : step === 0 ? 650 : 310,
    )
    return () => window.clearTimeout(timer)
  }, [playing, step, watering])
  const jump = (i: number) => {
    setPlaying(false)
    setStep(i)
  }
  const stage =
    step === 24
      ? tr('Watering complete', 'انتهى الري')
      : step === watering
        ? tr('Watering begins', 'يبدأ الري')
        : step > watering
          ? tr('Watering', 'الري جارٍ')
          : tr('Before watering', 'قبل الري')
  const control = playing
    ? tr('Pause', 'إيقاف مؤقت')
    : step === 24
      ? tr('Replay', 'إعادة')
      : tr('Play', 'تشغيل')
  const compare = (label: React.ReactNode, ac: number) => (
    <div className="cycle-bar">
      <span>{label}</span>
      <div aria-hidden>
        <i style={{ width: (ac / plan.demand) * 100 + '%' }} />
        <i style={{ width: (Math.max(0, frame.demand - ac) / plan.demand) * 100 + '%' }} />
      </div>
      <strong>{litres(frame.demand - ac)}</strong>
    </div>
  )
  return (
    <dialog
      className="cycle"
      ref={dialog}
      aria-labelledby="cycle-title"
      aria-live="off"
      onClose={(e) => {
        if (!e.currentTarget.open) dismiss()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close()
      }}
    >
      <div className="cycle-inner">
        <header className="row">
          <div>
            <div className="cycle-location">
              {place} ·{' '}
              {example ? (
                <>
                  {tr('Modelled', 'تقدير')} ·{' '}
                  <bdi>
                    {new Date(example.date).toLocaleDateString(lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', {
                      timeZone: 'UTC',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </bdi>
                </>
              ) : plan.measured ? (
                tr('Daily scenario · mean', 'متوسط السيناريو اليومي')
              ) : (
                tr('Modelled average', 'متوسط تقديري')
              )}
            </div>
            <h2 id="cycle-title">{tr('Follow the water', 'تتبّع مسار المياه')}</h2>
          </div>
          <button
            className="cycle-close"
            aria-label={tr('Close', 'إغلاق')}
            onClick={() => dialog.current?.close()}
          >
            <X size={19} />
          </button>
        </header>
        {!plan.measured && (
          <div className="cycle-months" role="group" aria-label={tr('Month of irrigation', 'شهر الري')}>
            {cycles.months.map((_, i) => {
              const date = new Date(2025, i, 1)
              return (
                <button
                  key={i}
                  aria-label={date.toLocaleString(lang, { month: 'long' })}
                  aria-pressed={i === month}
                  onClick={() => {
                    setMonth(i)
                    jump(24)
                  }}
                >
                  {date.toLocaleString(lang, { month: 'short' })}
                </button>
              )
            })}
          </div>
        )}
        {!plan.measured && (
          <div
            className="cycle-ranks"
            role="group"
            aria-label={tr(
              'Ranked by AC water reused with storage',
              'حسب كمية مياه المكيف المستخدمة مع التخزين',
            )}
          >
            {(['low', 'average', 'high'] as const).map((k) => (
              <button
                key={k}
                aria-pressed={mode === k}
                data-testid={'cycle-' + k}
                onClick={() => {
                  setMode(k)
                  jump(24)
                }}
              >
                {k === 'average'
                  ? tr('Monthly mean', 'متوسط الشهر')
                  : k === 'low'
                    ? tr('Low reuse', 'منخفض')
                    : tr('High reuse', 'مرتفع')}
              </button>
            ))}
          </div>
        )}
        {!plan.tank && (
          <p>{tr('Preview only. Your plan still has no tank.', 'للمعاينة فقط. لا تزال خطتك دون خزان.')}</p>
        )}
        <div className="cycle-visual">
          <div className="cycle-scene">
            <div>
              <strong dir="ltr">{time}</strong>
              <span>{stage}</span>
            </div>
            <Tank
              level={frame.stored / tank}
              filling={frame.inflow > 0}
              irrigating={frame.draw > 0}
              playing={playing}
            />
            <div>
              <strong>{litres(frame.stored)}</strong>
              <span>{tr('In the tank', 'في الخزان')}</span>
            </div>
          </div>
          <div className="cycle-key">
            <span>{tr('Tank level', 'مستوى الخزان')}</span>
            <span>{tr('Drag to explore', 'اسحب لتغيير الوقت')}</span>
          </div>
          <div className="cycle-plot" dir="ltr">
            <svg viewBox="0 0 480 72" preserveAspectRatio="none" aria-hidden>
              <rect x={watering * 20} width={plan.duration * 20} height="72" fill="var(--well)" opacity=".13" />
              {[0, 18, 36, 54, 72].map((y) => (
                <path key={y} d={'M0 ' + y + 'H480'} stroke="var(--line)" strokeDasharray="3 3" />
              ))}
              <polyline points={series} fill="none" stroke="var(--reuse)" opacity=".4" strokeWidth="2" />
              <polygon
                points={'0,72 ' + series + ' 480,72'}
                style={{ clipPath: 'inset(0 ' + ((24 - step) / 24) * 100 + '% 0 0)' }}
                fill="var(--reuse)"
                opacity=".2"
              />
              <path
                className="cycle-cursor"
                d="M0 0v72"
                style={{ transform: 'translateX(' + step * 20 + 'px)' }}
                stroke="var(--paper)"
                strokeWidth="1.5"
              />
            </svg>
            <span style={{ left: (step / 24) * 100 + '%', bottom: (frame.stored / tank) * 100 + '%' }} />
            <input
              aria-label={tr('Tank level by hour', 'مستوى الخزان كل ساعة')}
              type="range"
              min={0}
              max={24}
              step={1}
              value={step}
              aria-valuetext={time + ' · ' + stage + ' · ' + format(frame.stored) + ' ' + L}
              onChange={(e) => jump(Number(e.target.value))}
            />
          </div>
          <div className="cycle-hours" dir="ltr">
            {[0, 6, 12, 18, 24].map((h) => (
              <span key={h}>{clock(start + h)}</span>
            ))}
          </div>
          <div className="cycle-controls">
            <button
              onClick={() => {
                if (step === 24) setStep(0)
                setPlaying(!playing)
              }}
              data-testid="cycle-play"
            >
              {playing ? <Pause size={14} /> : step === 24 ? <RotateCcw size={14} /> : <Play size={14} />}
              {control}
            </button>
            <button onClick={() => jump(watering)}>
              {tr('Start of irrigation', 'بداية الري')} <bdi dir="ltr">{clock(plan.start)}</bdi>
            </button>
            <button onClick={() => jump(24)}>{tr('See result', 'النتيجة')}</button>
          </div>
        </div>
        <div className="cycle-comparison">
          <div className="row">
            <h3>{tr('Well water pumped', 'المياه المضخوخة من البئر')}</h3>
            <span>
              {tr('AC', 'المكيّف')} <i /> {tr('Well', 'البئر')}
            </span>
          </div>
          {compare(tr('No tank', 'دون خزان'), frame.direct)}
          {compare(
            <bdi>
              {lang === 'ar' && 'خزان '}
              {n(tank, Number.isInteger(tank) ? 0 : 2)} {L}
              {lang === 'en' && ' tank'}
            </bdi>,
            frame.used,
          )}
        </div>
        <div className="cycle-outcome" aria-live={playing ? 'off' : 'polite'}>
          {step <= watering ? (
            <>
              {tr('Demand', 'الطلب')} {litres(plan.demand)} · {tr('Opening stock', 'المخزون الأولي')}{' '}
              {litres(frames[0].stored)}
            </>
          ) : (
            <>
              <strong data-testid="cycle-delta">{litres(frame.used - frame.direct)}</strong>{' '}
              {tr('less pumping with storage', 'توفير في الضخ بفضل التخزين')}
            </>
          )}
        </div>
        {!plan.measured && (
          <div className="cycle-risk">
            {tr('With storage, the well was needed in', 'مع التخزين، لزم ضخ مياه البئر في')}{' '}
            <b>
              {n(backup)} {tr('of', 'من أصل')} {n(count)}
            </b>{' '}
            {tr('cycles in ' + monthName + '.', 'دورة في ' + monthName + '.')}
          </div>
        )}
        <p className="cycle-note">
          {plan.measured ? (
            tr(
              'Your daily collection repeats evenly across AC hours.',
              'تتوزع الكمية اليومية بالتساوي على ساعات تشغيل المكيّف.',
            )
          ) : (
            <>
              {example ? (
                mode === 'low' ? (
                  tr('10th percentile of reuse', 'المئين العاشر لإعادة الاستخدام')
                ) : (
                  tr('90th percentile of reuse', 'المئين التسعون لإعادة الاستخدام')
                )
              ) : (
                <bdi dir="ltr">
                  {startYear}–{endYear}
                </bdi>
              )}
              {' · '}
              {tr('UAE time', 'توقيت الإمارات')}
            </>
          )}
          {' · '}
          {tr('Rounded separately', 'تُقرّب الأرقام كلّ على حدة')}
        </p>
      </div>
    </dialog>
  )
}

// The sight gauge and the plot share a fixed scale of zero to tank capacity.
export function Tank({
  level,
  filling,
  irrigating,
  playing,
}: {
  level: number
  filling: boolean
  irrigating: boolean
  playing: boolean
}) {
  const top = 95 - 76 * Math.min(1, Math.max(0, level))
  return (
    <svg
      viewBox="0 0 232 108"
      className="cycle-tank"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden
    >
      <defs>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="var(--reuse)" stopOpacity=".92" />
          <stop offset="1" stopColor="var(--reuse)" stopOpacity=".35" />
        </linearGradient>
        <clipPath id="vessel">
          <rect x="80" y="19" width="72" height="76" rx="10" />
        </clipPath>
      </defs>
      <path opacity=".35" d="M8 98H224M24 102h36m111 0h22" />
      <rect x="4" y="18" width="52" height="25" rx="5" />
      <path d="M10 35h40m-37 4h34m-6-15h7M14 53q-6 5 0 11m9-11q-6 5 0 11m9-11q-6 5 0 11" opacity=".66" />
      <path d="M43 43v31h35m76 12h49v9" opacity=".3" strokeWidth="4" />
      <g stroke="var(--reuse)" strokeDasharray="4 7" strokeWidth="3" className={playing ? 'flowing' : ''}>
        {filling && <path d="M43 43v31h35" />}
        {irrigating && <path d="M154 86h49v9" />}
      </g>
      <path d="M101 16v-6h30v6M76 36h80M76 77h80" />
      <rect x="77" y="16" width="78" height="82" rx="12" fill="var(--ink)" />
      <g clipPath="url(#vessel)">
        <rect
          width="72"
          height="76"
          x="80"
          fill="url(#water)"
          stroke="none"
          style={{ transform: 'translateY(' + top + 'px)' }}
        />
      </g>
      <path d="M84 38h8m-8 19h14m-14 19h8" />
      <path d="M209 97q-9-16-4-39m0 39q-6-16 0-39" opacity=".45" />
      <path
        d="M205 58q-19 1-24 16 12-14 24-16-16-14-31-1 15-6 31 1-12-22-23-20 14 2 23 20-2-21 9-29-9 12-9 29 12-21 25-12-14-3-25 12 16-5 23 9-11-10-23-9 12 4 13 18-3-10-13-18Z"
        fill="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  )
}

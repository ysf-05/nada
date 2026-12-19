import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, BookOpen, X } from 'lucide-react'
import { usePlan } from '@/lib/planner'
import type { Analysis } from '@/model/hourly'
import { Tank } from './WaterCycle'
import './plan-guide.css'

export default function PlanGuide({ result }: { result: Analysis | null | undefined }) {
  const { site, lang, p, tr, n, yr, percent } = usePlan()
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])
  function go(id: 'setup' | 'balance') {
    dialog.current?.close()
    const el = document.getElementById(id)
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'start' })
  }
  return (
    <>
      <button
        className="guide-open"
        data-testid="plan-guide"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <BookOpen size={17} />
        {tr('How Thamad works', 'كيف يعمل ثمد؟')}
      </button>
      {open && (
        <dialog
          onClose={() => setOpen(false)}
          className="cycle guide"
          ref={dialog}
          aria-labelledby="guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) dialog.current?.close()
          }}
        >
          <div className="cycle-inner">
            <header className="row">
              <div>
                <div className="cycle-location">
                  {tr('Al Dhafra · Groundwater protection', 'الظفرة · حماية المياه الجوفية')}
                </div>
                <h2 id="guide-title">{tr('From AC drain to irrigation', 'من تصريف المكيّف إلى الريّ')}</h2>
              </div>
              <button
                className="cycle-close"
                aria-label={tr('Close', 'إغلاق')}
                onClick={() => dialog.current?.close()}
              >
                <X size={18} />
              </button>
            </header>
            <div className="guide-fact">
              <strong dir="ltr">20×</strong>
              <div>
                <p>
                  {tr(
                    'In 2021, Abu Dhabi reported pumping groundwater about 20 times faster than nature replenished it. Overpumping can make groundwater saltier.',
                    'في عام 2021، أفادت أبوظبي بأن معدل ضخ المياه الجوفية بلغ نحو 20 ضعف معدل تجدّدها الطبيعي. وقد يزيد الضخ المفرط من ملوحتها.',
                  )}
                </p>
                <a
                  href="https://www.ead.gov.ae/en/Media-Centre/News/022021-Groundwater-Feature"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {tr('Environment Agency – Abu Dhabi', 'هيئة البيئة – أبوظبي')} <ArrowUpRight size={13} />
                </a>
              </div>
            </div>
            <div className="guide-flow">
              <Tank level={0.56} filling irrigating playing />
              <div>
                <h3>{tr('Where the water comes from', 'من أين تأتي المياه؟')}</h3>
                <p>
                  {tr(
                    'As an AC cools humid air, water collects on its cold coil. Use it during watering or store it in a tank for later. The well supplies the rest.',
                    'عندما يبرّد المكيّف الهواء الرطب، يتكثّف بخار الماء على ملف التبريد. يمكن استخدام المياه وقت الريّ أو تخزينها في خزان لوقت لاحق. وتوفّر البئر الكمية المتبقية.',
                  )}
                </p>
              </div>
            </div>
            {result && (
              <div className="guide-impact">
                <h3>
                  {site.name[lang]} ·{' '}
                  {p.measured
                    ? tr('Daily scenario', 'سيناريو يومي')
                    : tr('Your modelled impact', 'الأثر المقدّر لخطتك')}
                </h3>
                <div className="guide-values">
                  <div>
                    {tr('AC water reused', 'مياه المكيّف المستخدمة')}
                    <strong data-testid="guide-reuse">
                      {n(result.used)} <small>{yr}</small>
                    </strong>
                  </div>
                  <div>
                    {tr('Still from the well', 'المتبقي من البئر')}
                    <strong>
                      {n(result.total.well * result.annual)} <small>{yr}</small>
                    </strong>
                  </div>
                </div>
                <div className="guide-bar" aria-hidden>
                  <i style={{ width: result.coverage * 100 + '%' }} />
                </div>
                <p>
                  <bdi dir="ltr">{percent(100 * result.coverage)}</bdi>{' '}
                  {tr(
                    'of this line’s demand could come from the AC. Verify the reduction at the well meter.',
                    'من احتياج هذا الخط قد يوفّره المكيّف. تحقّق من انخفاض الضخ بقراءة عدّاد البئر.',
                  )}
                </p>
              </div>
            )}
            <p className="guide-note">
              {tr(
                'For landscape irrigation only. Have a qualified operator check water quality, separate plumbing and local requirements before reuse.',
                'لريّ المسطحات الخضراء فقط. استعن بمختص للتحقق من جودة المياه وفصل الأنابيب والاشتراطات المحلية قبل الاستخدام.',
              )}
            </p>
            <div className="guide-actions">
              <button className="action" data-testid="guide-setup" onClick={() => go('setup')}>
                {tr('Set up my line', 'أدخل بيانات خط الريّ')} <ArrowDown size={15} />
              </button>
              {result && (
                <button className="minor" data-testid="guide-result" onClick={() => go('balance')}>
                  {tr('View my estimate', 'اعرض تقديري')}
                </button>
              )}
            </div>
          </div>
        </dialog>
      )}
    </>
  )
}

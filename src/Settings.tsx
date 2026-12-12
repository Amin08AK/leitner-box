import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Download, FileJson, FlaskConical, Upload } from 'lucide-react'
import { fa } from './format'
import type { Library, StudyData } from './model'
import { Confirm } from './shared'
import { parseBackup } from './storage'

function download({ cards, decks }: Library) {
  const blob = new Blob([JSON.stringify({ decks, cards }, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.download = 'varagh-' + new Date().toISOString().slice(0, 10) + '.json'
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export function Settings({ data, setData, clearResult }: {
  data: StudyData
  setData: Dispatch<SetStateAction<StudyData>>
  clearResult: () => void
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<Library | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function read(file: File) {
    setLoading(true)
    setMessage('')
    setError('')
    try {
      setBackup(parseBackup(await file.text()))
    } catch (e) {
      setError((e instanceof Error ? e.message : 'فایل قابل خواندن نیست.') + ' کارت‌های فعلی تغییر نکردند.')
    } finally {
      setLoading(false)
    }
  }

  return <section className="settings stack">
    <h1>تنظیمات</h1>
    <div className="panel stack">
      <div className="row">
        <h2><FlaskConical /> حالت آزمایشی</h2>
        <button className="switch" role="switch" aria-label="حالت آزمایشی" aria-checked={data.settings.practice}
          onClick={() => setData(prev => ({ ...prev, settings: { practice: !prev.settings.practice } }))} />
      </div>
      <p>با روشن کردن این گزینه، فاصلهٔ مرورها به دقیقه حساب می‌شود. موعدهایی که قبلاً ثبت شده‌اند تغییری نمی‌کنند.</p>
      <div className="intervals">
        {[1, 2, 4, 8, 16].map((n, i) => <div key={n}>
          <small>جعبهٔ {fa(i + 1)}</small><strong>{fa(n)} {data.settings.practice ? 'دقیقه' : 'روز'}</strong>
        </div>)}
      </div>
    </div>
    <div className="panel stack">
      <h2><FileJson /> فایل پشتیبان</h2>
      <p>اطلاعات روی همین مرورگر می‌ماند. برای انتقال مجموعه‌ها، کارت‌ها و زمان مرورشان به دستگاه دیگر یک فایل JSON بگیر. تنظیمات و جلسهٔ باز در فایل ذخیره نمی‌شوند.</p>
      <div className="row actions-inline">
        <button className="button primary" onClick={() => download(data)}><Download /> دریافت فایل JSON</button>
        <button className="button secondary" onClick={() => fileInput.current?.click()} disabled={loading}>
          <Upload /> {loading ? 'در حال بررسی…' : 'ورود از فایل JSON'}
        </button>
        <input hidden ref={fileInput} type="file" accept=".json,application/json" onChange={e => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void read(file)
        }} />
      </div>
      {error && <p className="bad" role="alert">{error}</p>}
      {message && <p className="good" role="status">{message}</p>}
    </div>
    {backup && <Confirm title="جایگزینی مجموعه‌ها" label="جایگزینی" cancel={() => setBackup(null)}
      accept={() => {
        setData(prev => ({ ...prev, ...backup, session: null }))
        clearResult()
        setBackup(null)
        setMessage('فایل وارد شد. مجموعه‌ها را از فهرست بالا ببین.')
      }}>این فایل شامل {fa(backup.decks.length)} مجموعه و {fa(backup.cards.length)} کارت است. تمام مجموعه‌های فعلی جایگزین و جلسهٔ باز بسته می‌شود. ادامه می‌دهی؟</Confirm>}
  </section>
}

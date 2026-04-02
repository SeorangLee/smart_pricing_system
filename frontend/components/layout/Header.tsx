'use client'

import { useI18n } from '@/lib/i18nContext'
import type { Lang } from '@/lib/i18n'

export default function Header() {
  const { lang, setLang } = useI18n()

  return (
    <header className="flex h-12 shrink-0 items-center justify-end border-b border-slate-200 bg-white px-6">
      <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
        {(['ko', 'en'] as Lang[]).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
              lang === l
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {l === 'ko' ? '한국어' : 'English'}
          </button>
        ))}
      </div>
    </header>
  )
}

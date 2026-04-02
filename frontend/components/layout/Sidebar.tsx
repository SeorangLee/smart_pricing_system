'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BarChart3, Package, TrendingUp } from 'lucide-react'
import { useI18n } from '@/lib/i18nContext'

export default function Sidebar() {
  const pathname = usePathname()
  const { t } = useI18n()

  const NAV = [
    { label: t.nav.dashboard, href: '/', icon: BarChart3 },
    { label: t.nav.products, href: '/products', icon: Package },
  ]

  return (
    <aside className="flex w-60 shrink-0 flex-col bg-slate-900">
      {/* Brand */}
      <div className="flex items-center gap-2.5 border-b border-slate-700/60 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
          <TrendingUp className="h-4 w-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">SmartPrice</p>
          <p className="text-[11px] text-slate-400">Pricing Intelligence</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 px-3 py-4">
        {NAV.map(({ label, href, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Status indicator */}
      <div className="border-t border-slate-700/60 px-5 py-4">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="text-xs text-slate-400">{t.nav.backendConnected}</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-600">localhost:8000</p>
      </div>
    </aside>
  )
}

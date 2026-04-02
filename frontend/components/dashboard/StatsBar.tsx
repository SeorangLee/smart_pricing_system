'use client'

import type { Product, PriceRecommendation } from '@/lib/types'
import { formatPrice } from '@/lib/utils'
import { useI18n } from '@/lib/i18nContext'
import { Package, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react'

interface StatsBarProps {
  products: Product[]
  recommendations: Record<number, PriceRecommendation>
}

export default function StatsBar({ products, recommendations }: StatsBarProps) {
  const { t } = useI18n()

  const total = products.length
  const withRec = Object.keys(recommendations).length
  const savingsCount = Object.values(recommendations).filter((r) => r.recommended_price < r.current_price).length
  const avgRec =
    withRec > 0
      ? Object.values(recommendations).reduce((sum, r) => sum + r.recommended_price, 0) / withRec
      : 0

  const stats = [
    { label: t.stats.totalProducts, value: total, icon: Package, colour: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: t.stats.withRecommendations, value: withRec, icon: TrendingUp, colour: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: t.stats.priceReductions, value: savingsCount, icon: AlertTriangle, colour: 'text-amber-600', bg: 'bg-amber-50' },
    { label: t.stats.avgRecommended, value: avgRec > 0 ? formatPrice(avgRec) : '—', icon: CheckCircle, colour: 'text-slate-600', bg: 'bg-slate-50' },
  ]

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map(({ label, value, icon: Icon, colour, bg }) => (
        <div key={label} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${bg}`}>
            <Icon className={`h-5 w-5 ${colour}`} />
          </div>
          <div>
            <p className="text-xl font-semibold text-slate-900">{value}</p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

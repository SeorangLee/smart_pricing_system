'use client'

import { useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { useI18n } from '@/lib/i18nContext'
import { api } from '@/lib/api'
import StatsBar from '@/components/dashboard/StatsBar'
import ProductCard from '@/components/dashboard/ProductCard'
import Spinner from '@/components/ui/Spinner'
import { LayoutGrid } from 'lucide-react'

export default function DashboardPage() {
  const { t } = useI18n()
  const { products, recommendations, setProducts, setRecommendation } = useStore()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [scraperConfigured, setScraperConfigured] = useState(false)

  useEffect(() => {
    api.scraperStatus().then((s) => setScraperConfigured(s.configured)).catch(() => {})
    async function init() {
      try {
        const prods = await api.getProducts()
        setProducts(prods)
        await Promise.allSettled(
          prods.map(async (p) => {
            try {
              const rec = await api.getRecommendation(p.id)
              setRecommendation(p.id, rec)
            } catch {
              // No recommendation available yet — skip silently
            }
          })
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'error')
      } finally {
        setLoading(false)
      }
    }
    init()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleRefreshRec(id: number) {
    const rec = await api.getRecommendation(id)
    setRecommendation(id, rec)
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{t.dashboard.title}</h1>
        <p className="mt-0.5 text-sm text-slate-500">{t.dashboard.productCount(products.length)}</p>
      </div>

      {/* Stats */}
      <StatsBar products={products} recommendations={recommendations} />

      {/* Content */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <Spinner size="lg" />
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50 py-16 text-center">
          <p className="font-medium text-rose-700">{t.dashboard.backendError}</p>
          <p className="mt-1 text-sm text-rose-500">{error}</p>
          <p className="mt-2 text-xs text-rose-400">{t.dashboard.backendHint}</p>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-20 text-center">
          <LayoutGrid className="h-10 w-10 text-slate-300" />
          <p className="mt-4 font-medium text-slate-500">{t.dashboard.empty}</p>
          <p className="mt-1 text-sm text-slate-400">{t.dashboard.emptyHint}</p>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              recommendation={recommendations[product.id]}
              onRefreshRec={handleRefreshRec}
              scraperConfigured={scraperConfigured}
            />
          ))}
        </div>
      )}
    </div>
  )
}

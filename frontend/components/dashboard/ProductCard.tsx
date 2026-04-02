'use client'

import { useState } from 'react'
import type { Product, PriceRecommendation, MarketSnapshot } from '@/lib/types'
import { formatPrice, formatDiff, diffColour } from '@/lib/utils'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Spinner from '@/components/ui/Spinner'
import Modal from '@/components/ui/Modal'
import { api } from '@/lib/api'
import { useStore } from '@/lib/store'
import { useI18n } from '@/lib/i18nContext'
import { RefreshCw, CheckCheck, BarChart2, ExternalLink, TrendingDown, TrendingUp, Minus } from 'lucide-react'

interface ProductCardProps {
  product: Product
  recommendation: PriceRecommendation | undefined
  onRefreshRec: (id: number) => Promise<void>
  scraperConfigured?: boolean
}

export default function ProductCard({
  product,
  recommendation,
  onRefreshRec,
  scraperConfigured = false,
}: ProductCardProps) {
  const { t } = useI18n()
  const [loadingRec, setLoadingRec] = useState(false)
  const [applying, setApplying] = useState(false)
  const [showMarket, setShowMarket] = useState(false)
  const [loadingMarket, setLoadingMarket] = useState(false)
  const [marketData, setMarketData] = useState<MarketSnapshot | null>(null)
  const [pendingPrice, setPendingPrice] = useState<number | null>(null)
  const [applyingPrice, setApplyingPrice] = useState(false)
  const [priceError, setPriceError] = useState<string | null>(null)
  const updateProductPrice = useStore((s) => s.updateProductPrice)

  const recDiff = recommendation
    ? recommendation.recommended_price - recommendation.current_price
    : 0

  async function handleRefresh() {
    setLoadingRec(true)
    try { await onRefreshRec(product.id) }
    finally { setLoadingRec(false) }
  }

  async function handleApply() {
    if (!recommendation) return
    setApplying(true)
    try {
      await api.applyRecommendation(product.id)
      updateProductPrice(product.id, recommendation.recommended_price)
    } catch (e) { console.error(e) }
    finally { setApplying(false) }
  }

  async function handleMarketCheck() {
    setShowMarket(true)
    if (marketData) return // 이미 조회한 데이터 재사용
    setLoadingMarket(true)
    try {
      const data = await api.getMarketSnapshot(product.id)
      setMarketData(data)
    } catch (e) { console.error(e) }
    finally { setLoadingMarket(false) }
  }

  async function handleRefreshMarket() {
    setLoadingMarket(true)
    setMarketData(null)
    setPendingPrice(null)
    setPriceError(null)
    try {
      const data = await api.getMarketSnapshot(product.id)
      setMarketData(data)
    } catch (e) { console.error(e) }
    finally { setLoadingMarket(false) }
  }

  function adjustPrice(delta: number) {
    const base = pendingPrice ?? product.current_price
    setPendingPrice(Math.max(0, base + delta))
    setPriceError(null)
  }

  function matchMarketLowest() {
    if (marketData?.market_lowest) {
      setPendingPrice(marketData.market_lowest)
      setPriceError(null)
    }
  }

  async function handleApplyPrice() {
    if (pendingPrice === null) return
    setApplyingPrice(true)
    setPriceError(null)
    try {
      await api.updatePrice(product.id, pendingPrice)
      updateProductPrice(product.id, pendingPrice)
      setPendingPrice(null)
    } catch (e: unknown) {
      setPriceError(e instanceof Error ? e.message : '가격 적용 실패')
    } finally {
      setApplyingPrice(false)
    }
  }

  // 시세 비교 상태
  const diff = marketData?.difference ?? null
  const diffAbs = diff !== null ? Math.abs(diff) : null
  const isExpensive = diff !== null && diff > 0
  const isCheaper = diff !== null && diff < 0
  const isSame = diff === 0

  return (
    <>
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
        {/* Header */}
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-semibold text-slate-900">{product.name}</h3>
              {product.sku && <p className="text-xs text-slate-400">SKU: {product.sku}</p>}
            </div>
            <Badge variant={product.is_active ? 'success' : 'default'}>
              {product.is_active ? t.card.active : t.card.inactive}
            </Badge>
          </div>
        </div>

        {/* Prices */}
        <div className="flex-1 px-5 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{t.card.current}</p>
              <p className="mt-0.5 text-lg font-semibold text-slate-900">
                {formatPrice(product.current_price)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{t.card.recommended}</p>
              {recommendation ? (
                <p className="mt-0.5 text-lg font-semibold text-emerald-600">
                  {formatPrice(recommendation.recommended_price)}
                </p>
              ) : (
                <p className="mt-0.5 text-lg text-slate-300">—</p>
              )}
            </div>
          </div>

          {recommendation && (
            <div className="mt-3 flex items-center gap-1.5">
              <span className={`text-sm font-medium ${diffColour(recDiff)}`}>{formatDiff(recDiff)}</span>
              <span className="text-xs text-slate-400">
                ({recDiff > 0 ? '+' : ''}{((recDiff / recommendation.current_price) * 100).toFixed(1)}%)
              </span>
            </div>
          )}

          {recommendation?.reasoning && (
            <p className="mt-2 line-clamp-2 text-xs text-slate-500">{recommendation.reasoning}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3">
          <Button variant="ghost" size="sm" onClick={handleRefresh} loading={loadingRec} className="shrink-0">
            <RefreshCw className="h-3.5 w-3.5" />
            {t.card.refresh}
          </Button>

          {scraperConfigured && (
            <Button variant="ghost" size="sm" onClick={handleMarketCheck} className="shrink-0">
              <BarChart2 className="h-3.5 w-3.5" />
              {t.market.checkBtn}
            </Button>
          )}

          {recommendation && (
            <Button variant="primary" size="sm" onClick={handleApply} loading={applying} className="ml-auto shrink-0">
              <CheckCheck className="h-3.5 w-3.5" />
              {t.card.apply}
            </Button>
          )}
        </div>
      </div>

      {/* Market Price Modal */}
      <Modal
        open={showMarket}
        onClose={() => { setShowMarket(false); setPendingPrice(null); setPriceError(null) }}
        title={`${product.name} — ${t.market.title}`}
        maxWidth="lg"
      >
        {loadingMarket ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Spinner size="lg" />
            <p className="text-sm text-slate-400">네이버 쇼핑 조회 중...</p>
          </div>
        ) : !marketData ? (
          <p className="py-10 text-center text-sm text-slate-400">{t.market.noData}</p>
        ) : marketData.results.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">{t.market.noData}</p>
        ) : (
          <div className="space-y-6">
            {/* 가격 비교 요약 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4">
                <p className="text-xs font-medium text-slate-400">{t.market.myPrice}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatPrice(marketData.my_price)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4">
                <p className="text-xs font-medium text-slate-400">{t.market.marketLowest}</p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">
                  {marketData.market_lowest ? formatPrice(marketData.market_lowest) : '—'}
                </p>
              </div>
            </div>

            {/* 차이 배너 */}
            {diff !== null && diffAbs !== null && (
              <div className={`flex items-center gap-3 rounded-xl border px-5 py-3 ${
                isExpensive
                  ? 'border-rose-200 bg-rose-50'
                  : isCheaper
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-slate-200 bg-slate-50'
              }`}>
                {isExpensive && <TrendingUp className="h-5 w-5 shrink-0 text-rose-500" />}
                {isCheaper && <TrendingDown className="h-5 w-5 shrink-0 text-emerald-500" />}
                {isSame && <Minus className="h-5 w-5 shrink-0 text-slate-400" />}
                <div>
                  <p className={`text-sm font-semibold ${
                    isExpensive ? 'text-rose-700' : isCheaper ? 'text-emerald-700' : 'text-slate-600'
                  }`}>
                    {isSame
                      ? t.market.samePrice
                      : isExpensive
                        ? t.market.moreExpensive(diffAbs)
                        : t.market.cheaper(diffAbs)
                    }
                  </p>
                  <p className="text-xs text-slate-500">
                    ({isExpensive ? '+' : isCheaper ? '-' : ''}
                    {diff !== 0 && marketData.market_lowest
                      ? ((Math.abs(diff) / marketData.market_lowest) * 100).toFixed(1)
                      : '0'}%)
                  </p>
                </div>

                {/* 새로고침 */}
                <button
                  onClick={handleRefreshMarket}
                  className="ml-auto flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white hover:text-slate-600"
                  title="새로고침"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* 가격 조정 */}
            {marketData.market_lowest !== null && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 space-y-3">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">내 가격 조정</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={matchMarketLowest}
                    className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    최저가 맞추기
                  </button>
                  {[-10, -100, -1_000, -10_000].map((delta) => (
                    <button
                      key={delta}
                      onClick={() => adjustPrice(delta)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      {delta.toLocaleString()}원
                    </button>
                  ))}
                </div>

                {pendingPrice !== null && (
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <p className="text-xs text-slate-400">적용 예정가</p>
                      <p className="text-lg font-bold text-indigo-600">{formatPrice(pendingPrice)}</p>
                      {priceError && <p className="mt-0.5 text-xs text-rose-500">{priceError}</p>}
                    </div>
                    <button
                      onClick={() => { setPendingPrice(null); setPriceError(null) }}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      취소
                    </button>
                    <Button variant="primary" size="sm" onClick={handleApplyPrice} loading={applyingPrice}>
                      <CheckCheck className="h-3.5 w-3.5" />
                      적용
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* 쇼핑몰 목록 */}
            <div>
              <p className="mb-2 text-xs font-medium text-slate-400">
                검색어: <span className="font-semibold text-slate-600">"{marketData.search_query}"</span>
                {' · '}{t.market.totalFound(marketData.total_found)}
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                      <th className="px-4 py-2.5">{t.market.storeName}</th>
                      <th className="px-4 py-2.5">{t.market.storePrice}</th>
                      <th className="px-4 py-2.5 text-right">{t.market.viewStore}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {marketData.results.map((item, i) => (
                      <tr key={i} className={`transition-colors hover:bg-slate-50 ${i === 0 ? 'bg-emerald-50/40' : ''}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {i === 0 && (
                              <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                최저
                              </span>
                            )}
                            <span className="font-medium text-slate-800">{item.mall_name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-semibold ${i === 0 ? 'text-emerald-600' : 'text-slate-700'}`}>
                            {formatPrice(item.price)}
                          </span>
                          {i === 0 && marketData.my_price > item.price && (
                            <span className="ml-2 text-xs text-rose-500">
                              내 가격 +{formatPrice(marketData.my_price - item.price)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {item.link && (
                            <a
                              href={item.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-indigo-500 hover:underline"
                            >
                              {t.market.viewStore}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

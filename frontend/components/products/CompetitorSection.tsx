'use client'

import { useState } from 'react'
import type { Product, Competitor } from '@/lib/types'
import { api } from '@/lib/api'
import { useI18n } from '@/lib/i18nContext'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Spinner from '@/components/ui/Spinner'
import { PlusCircle, DollarSign, Zap } from 'lucide-react'

interface CompetitorSectionProps {
  product: Product
  scraperConfigured?: boolean
}

export default function CompetitorSection({ product, scraperConfigured = false }: CompetitorSectionProps) {
  const { t } = useI18n()
  const [competitors, setCompetitors] = useState<Competitor[]>([])
  const [loadingList, setLoadingList] = useState(false)
  const [listLoaded, setListLoaded] = useState(false)

  const [compForm, setCompForm] = useState({ name: '', url: '', description: '', initialPrice: '' })
  const [addingComp, setAddingComp] = useState(false)
  const [compError, setCompError] = useState<string | null>(null)
  const [scrapeStatus, setScrapeStatus] = useState<string | null>(null)

  const [priceForm, setPriceForm] = useState<Record<number, string>>({})
  const [recordingPrice, setRecordingPrice] = useState<Record<number, boolean>>({})

  async function loadCompetitors() {
    setLoadingList(true)
    try {
      const list = await api.getCompetitors(product.id)
      setCompetitors(list)
      setListLoaded(true)
    } finally {
      setLoadingList(false)
    }
  }

  async function handleAddCompetitor(e: React.FormEvent) {
    e.preventDefault()
    setCompError(null)
    setScrapeStatus(null)
    setAddingComp(true)
    try {
      const comp = await api.createCompetitor({
        product_id: product.id,
        name: compForm.name,
        url: compForm.url || undefined,
        description: compForm.description || undefined,
      })

      if (scraperConfigured) {
        // 자동 수집 — 백그라운드로 실행 (await 안 함)
        setScrapeStatus(t.competitor.scraping)
        api.scrapeProduct(product.id)
          .then((res) => setScrapeStatus(t.competitor.scrapeSuccess(res.scraped)))
          .catch(() => setScrapeStatus(null))
      } else {
        // 수동 가격 입력
        const price = parseFloat(compForm.initialPrice)
        if (!isNaN(price) && price > 0) {
          await api.recordCompetitorPrice({ competitor_id: comp.id, price })
        }
      }

      setCompetitors((prev) => [...prev, comp])
      setCompForm({ name: '', url: '', description: '', initialPrice: '' })
    } catch (err) {
      setCompError(err instanceof Error ? err.message : t.competitor.errorFallback)
    } finally {
      setAddingComp(false)
    }
  }

  async function handleRecordPrice(competitorId: number) {
    const price = parseFloat(priceForm[competitorId] ?? '')
    if (isNaN(price) || price <= 0) return
    setRecordingPrice((r) => ({ ...r, [competitorId]: true }))
    try {
      await api.recordCompetitorPrice({ competitor_id: competitorId, price })
      setPriceForm((f) => ({ ...f, [competitorId]: '' }))
    } catch (e) {
      console.error(e)
    } finally {
      setRecordingPrice((r) => ({ ...r, [competitorId]: false }))
    }
  }

  if (!listLoaded) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-10 text-center">
        <p className="text-sm text-slate-500">{t.competitor.manage(product.name)}</p>
        <Button variant="outline" size="sm" className="mt-3" loading={loadingList} onClick={loadCompetitors}>
          {t.competitor.load}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Competitor List */}
      <div className="space-y-3">
        {competitors.length === 0 && (
          <p className="text-sm text-slate-400">{t.competitor.empty}</p>
        )}
        {competitors.map((comp) => (
          <div key={comp.id} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-medium text-slate-800">{comp.name}</p>
                {comp.url && (
                  <a href={comp.url} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-indigo-500 hover:underline">
                    {comp.url}
                  </a>
                )}
              </div>
              <Badge variant={comp.is_active ? 'success' : 'default'}>
                {comp.is_active ? t.competitor.active : t.competitor.inactive}
              </Badge>
            </div>

            {/* 수동 가격 입력 — 자동 수집 여부와 무관하게 선택적 override 가능 */}
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-slate-400 hover:text-slate-600">
                {t.competitor.manualPriceLabel}
              </summary>
              <div className="mt-2 flex items-center gap-2">
                <DollarSign className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder={t.competitor.recordPlaceholder}
                  className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  value={priceForm[comp.id] ?? ''}
                  onChange={(e) => setPriceForm((f) => ({ ...f, [comp.id]: e.target.value }))}
                />
                <Button size="sm" variant="outline"
                  loading={recordingPrice[comp.id]}
                  onClick={() => handleRecordPrice(comp.id)}>
                  {t.competitor.record}
                </Button>
              </div>
            </details>
          </div>
        ))}
      </div>

      {/* Add Competitor Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <PlusCircle className="h-4 w-4 text-indigo-500" />
          {t.competitor.addTitle}
        </h4>

        {/* 자동 수집 안내 배너 */}
        {scraperConfigured && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2">
            <Zap className="h-4 w-4 shrink-0 text-indigo-500" />
            <p className="text-xs text-indigo-700">{t.competitor.autoScrapeNotice}</p>
          </div>
        )}

        <form onSubmit={handleAddCompetitor} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label={t.competitor.name}
              required
              placeholder="e.g. Coupang"
              value={compForm.name}
              onChange={(e) => setCompForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              label={t.competitor.url}
              placeholder="https://..."
              value={compForm.url}
              onChange={(e) => setCompForm((f) => ({ ...f, url: e.target.value }))}
            />
          </div>

          {/* 스크래퍼 미설정 시에만 수동 가격 입력란 표시 */}
          {!scraperConfigured && (
            <Input
              label={t.competitor.initialPrice}
              type="number"
              min="0"
              step="1"
              placeholder="e.g. 85000"
              value={compForm.initialPrice}
              onChange={(e) => setCompForm((f) => ({ ...f, initialPrice: e.target.value }))}
            />
          )}

          <Input
            label="Notes"
            placeholder={t.competitor.notesPlaceholder}
            value={compForm.description}
            onChange={(e) => setCompForm((f) => ({ ...f, description: e.target.value }))}
          />

          {compError && <p className="text-xs text-rose-600">{compError}</p>}

          {/* 수집 상태 피드백 */}
          {scrapeStatus && (
            <div className="flex items-center gap-2 text-xs text-indigo-600">
              {scrapeStatus === t.competitor.scraping
                ? <Spinner size="sm" />
                : <Zap className="h-3.5 w-3.5" />
              }
              {scrapeStatus}
            </div>
          )}

          <Button type="submit" size="sm" loading={addingComp}>
            {t.competitor.submit}
          </Button>
        </form>
      </div>
    </div>
  )
}

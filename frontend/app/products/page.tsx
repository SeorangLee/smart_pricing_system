'use client'

import { useEffect, useState } from 'react'
import type { Product } from '@/lib/types'
import { api } from '@/lib/api'
import { useStore } from '@/lib/store'
import { useI18n } from '@/lib/i18nContext'
import { formatPrice } from '@/lib/utils'
import Modal from '@/components/ui/Modal'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Spinner from '@/components/ui/Spinner'
import ProductForm from '@/components/products/ProductForm'
import CompetitorSection from '@/components/products/CompetitorSection'
import { Pencil, Trash2, Users, CheckCircle, Zap, RefreshCw, Settings2 } from 'lucide-react'

type ModalMode = 'add' | 'edit' | 'competitors' | 'interval' | null

interface Toast {
  id: number
  message: string
  type: 'success' | 'error'
}

const INTERVAL_PRESETS = [1, 3, 6, 12, 24]

export default function ProductsPage() {
  const { t } = useI18n()
  const { products, setProducts, deleteProduct } = useStore()

  const [loading, setLoading] = useState(true)
  const [modalMode, setModalMode] = useState<ModalMode>(null)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [justCreated, setJustCreated] = useState<Product | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [scrapingId, setScrapingId] = useState<number | null>(null)
  const [scrapingAll, setScrapingAll] = useState(false)
  const [scraperConfigured, setScraperConfigured] = useState(true)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [autoInterval, setAutoInterval] = useState(6)

  // Interval modal state
  const [intervalInput, setIntervalInput] = useState(6)
  const [savingInterval, setSavingInterval] = useState(false)

  useEffect(() => {
    api.getProducts().then(setProducts).finally(() => setLoading(false))
    api.scraperStatus()
      .then((s) => {
        setScraperConfigured(s.configured)
        setAutoInterval(s.interval_hours)
        setIntervalInput(s.interval_hours)
      })
      .catch(() => setScraperConfigured(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function addToast(message: string, type: 'success' | 'error') {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500)
  }

  function openAdd() { setSelectedProduct(null); setJustCreated(null); setModalMode('add') }
  function openEdit(p: Product) { setSelectedProduct(p); setModalMode('edit') }
  function openCompetitors(p: Product) { setSelectedProduct(p); setModalMode('competitors') }
  function openIntervalModal() { setIntervalInput(autoInterval); setModalMode('interval') }
  function closeModal() { setModalMode(null); setSelectedProduct(null); setJustCreated(null) }

  function handleSaved(product: Product) {
    if (modalMode === 'add') {
      setJustCreated(product)
      setSelectedProduct(product)
      setModalMode('competitors')
    } else {
      closeModal()
    }
  }

  async function handleDelete(p: Product) {
    if (!window.confirm(t.productList.confirmDelete(p.name))) return
    setDeletingId(p.id)
    try {
      await api.deleteProduct(p.id)
      deleteProduct(p.id)
    } catch {
      addToast(t.productList.deleteError, 'error')
    } finally {
      setDeletingId(null)
    }
  }

  async function handleScrape(p: Product) {
    setScrapingId(p.id)
    try {
      const result = await api.scrapeProduct(p.id)
      addToast(result.scraped === 0 ? t.scraper.noResults : t.scraper.success(result.scraped),
        result.scraped === 0 ? 'error' : 'success')
    } catch (e) {
      addToast(e instanceof Error ? e.message : t.scraper.notConfigured, 'error')
    } finally {
      setScrapingId(null)
    }
  }

  async function handleScrapeAll() {
    setScrapingAll(true)
    try {
      const result = await api.scrapeAll()
      addToast(t.scraper.success(result.total_scraped), 'success')
    } catch (e) {
      addToast(e instanceof Error ? e.message : t.scraper.notConfigured, 'error')
    } finally {
      setScrapingAll(false)
    }
  }

  async function handleSaveInterval() {
    const h = Math.max(1, Math.min(168, intervalInput))
    setSavingInterval(true)
    try {
      await api.updateScraperInterval(h)
      setAutoInterval(h)
      addToast(t.scraper.intervalSaved(h), 'success')
      closeModal()
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'error', 'error')
    } finally {
      setSavingInterval(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Toasts */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div key={toast.id}
            className={`rounded-lg px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
            }`}>
            {toast.message}
          </div>
        ))}
      </div>

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{t.productList.title}</h1>
          <div className="mt-1 flex items-center gap-2">
            <p className="text-sm text-slate-500">{t.dashboard.productCount(products.length)}</p>
            {scraperConfigured && (
              <button
                onClick={openIntervalModal}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs text-indigo-600 transition-colors hover:bg-indigo-100"
              >
                <Zap className="h-3 w-3" />
                {t.scraper.autoInterval(autoInterval)}
                <Settings2 className="h-3 w-3 opacity-60" />
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {scraperConfigured && (
            <Button variant="outline" size="sm" loading={scrapingAll} onClick={handleScrapeAll}>
              <RefreshCw className="h-3.5 w-3.5" />
              {t.scraper.scrapeAll}
            </Button>
          )}
          <Button size="sm" onClick={openAdd}>{t.productList.addButton}</Button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-20 text-center">
          <p className="font-medium text-slate-500">{t.productList.empty}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={openAdd}>
            {t.productList.addButton}
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3">{t.productList.colName}</th>
                <th className="px-5 py-3">{t.productList.colPrice}</th>
                <th className="hidden px-5 py-3 md:table-cell">{t.productList.colMinMax}</th>
                <th className="px-5 py-3">{t.productList.colStatus}</th>
                <th className="px-5 py-3 text-right">{t.productList.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="transition-colors hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">{p.name}</p>
                    {p.sku && <p className="text-xs text-slate-400">SKU: {p.sku}</p>}
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{formatPrice(p.current_price)}</td>
                  <td className="hidden px-5 py-4 text-slate-500 md:table-cell">
                    {formatPrice(p.min_price)} ~ {formatPrice(p.max_price)}
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant={p.is_active ? 'success' : 'default'}>
                      {p.is_active ? t.card.active : t.card.inactive}
                    </Badge>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1">
                      {scraperConfigured && (
                        <button onClick={() => handleScrape(p)} disabled={scrapingId === p.id}
                          title={t.scraper.scrapeBtn}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40">
                          {scrapingId === p.id ? <Spinner size="sm" /> : <Zap className="h-4 w-4" />}
                        </button>
                      )}
                      <button onClick={() => openCompetitors(p)} title="경쟁사 관리"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-indigo-600">
                        <Users className="h-4 w-4" />
                      </button>
                      <button onClick={() => openEdit(p)} title={t.productList.edit}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDelete(p)} disabled={deletingId === p.id}
                        title={t.productList.delete}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Modals ── */}

      {/* Add */}
      <Modal open={modalMode === 'add'} onClose={closeModal} title={t.modal.addTitle}>
        <ProductForm onSaved={handleSaved} onCancel={closeModal} />
      </Modal>

      {/* Edit */}
      <Modal open={modalMode === 'edit'} onClose={closeModal} title={t.modal.editTitle}>
        {selectedProduct && (
          <ProductForm product={selectedProduct} onSaved={closeModal} onCancel={closeModal} />
        )}
      </Modal>

      {/* Competitors */}
      <Modal open={modalMode === 'competitors'} onClose={closeModal}
        title={selectedProduct ? t.products.competitorsFor(selectedProduct.name) : ''} maxWidth="lg">
        {selectedProduct && (
          <div className="space-y-4">
            {justCreated && (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-medium text-emerald-800">{t.products.successMsg(justCreated.name)}</p>
                  <p className="text-xs text-emerald-600">{t.products.successHint}</p>
                </div>
              </div>
            )}
            <CompetitorSection product={selectedProduct} scraperConfigured={scraperConfigured} />
          </div>
        )}
      </Modal>

      {/* Interval Setting */}
      <Modal open={modalMode === 'interval'} onClose={closeModal}
        title={t.scraper.intervalSetting} maxWidth="sm">
        <div className="space-y-5">
          {/* Preset buttons */}
          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">{t.scraper.intervalLabel}</p>
            <div className="flex flex-wrap gap-2">
              {INTERVAL_PRESETS.map((h) => (
                <button
                  key={h}
                  onClick={() => setIntervalInput(h)}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                    intervalInput === h
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600'
                  }`}
                >
                  {h}h
                </button>
              ))}
            </div>
          </div>

          {/* Custom input */}
          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">직접 입력</p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={168}
                value={intervalInput}
                onChange={(e) => setIntervalInput(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <span className="text-sm text-slate-500">시간 (h)</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">{t.scraper.intervalHint}</p>
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="outline" onClick={closeModal} className="flex-1">
              {t.modal.cancel}
            </Button>
            <Button loading={savingInterval} onClick={handleSaveInterval} className="flex-1">
              저장
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

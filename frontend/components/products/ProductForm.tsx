'use client'

import { useState } from 'react'
import type { Product } from '@/lib/types'
import { api } from '@/lib/api'
import { useStore } from '@/lib/store'
import { useI18n } from '@/lib/i18nContext'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

interface ProductFormProps {
  /** When provided, switches to edit mode */
  product?: Product
  onSaved: (product: Product) => void
  onCancel?: () => void
}

export default function ProductForm({ product, onSaved, onCancel }: ProductFormProps) {
  const { t } = useI18n()
  const { addProduct, updateProduct } = useStore()
  const isEdit = !!product

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: product?.name ?? '',
    sku: product?.sku ?? '',
    description: product?.description ?? '',
    current_price: product?.current_price?.toString() ?? '',
    base_cost: product?.base_cost?.toString() ?? '',
    min_price: product?.min_price?.toString() ?? '',
    max_price: product?.max_price?.toString() ?? '',
  })

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const payload = {
        name: form.name,
        sku: form.sku,
        description: form.description || undefined,
        current_price: parseFloat(form.current_price),
        base_cost: parseFloat(form.base_cost),
        min_price: parseFloat(form.min_price),
        max_price: parseFloat(form.max_price),
      }

      let saved: Product
      if (isEdit && product) {
        saved = await api.updateProduct(product.id, payload)
        updateProduct(saved)
      } else {
        saved = await api.createProduct(payload)
        addProduct(saved)
      }
      onSaved(saved)
    } catch (err) {
      setError(err instanceof Error ? err.message : t.form.errorFallback)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label={t.form.name}
          required
          placeholder={t.form.namePlaceholder}
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
        />
        <Input
          label={t.form.sku}
          required
          placeholder={t.form.skuPlaceholder}
          value={form.sku}
          onChange={(e) => set('sku', e.target.value)}
        />
      </div>

      <Input
        label={t.form.description}
        placeholder={t.form.descPlaceholder}
        value={form.description}
        onChange={(e) => set('description', e.target.value)}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label={t.form.currentPrice}
          required
          type="number"
          min="0"
          step="1"
          placeholder="e.g. 89000"
          value={form.current_price}
          onChange={(e) => set('current_price', e.target.value)}
        />
        <Input
          label={t.form.baseCost}
          required
          type="number"
          min="0"
          step="1"
          placeholder="e.g. 45000"
          value={form.base_cost}
          onChange={(e) => set('base_cost', e.target.value)}
          hint={t.form.baseCostHint}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label={t.form.minPrice}
          required
          type="number"
          min="0"
          step="1"
          placeholder="e.g. 70000"
          value={form.min_price}
          onChange={(e) => set('min_price', e.target.value)}
        />
        <Input
          label={t.form.maxPrice}
          required
          type="number"
          min="0"
          step="1"
          placeholder="e.g. 120000"
          value={form.max_price}
          onChange={(e) => set('max_price', e.target.value)}
        />
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="flex gap-3 pt-1">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            {t.modal.cancel}
          </Button>
        )}
        <Button type="submit" loading={loading} className="flex-1">
          {isEdit ? t.form.updateSubmit : t.form.submit}
        </Button>
      </div>
    </form>
  )
}

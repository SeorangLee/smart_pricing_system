import type {
  Competitor,
  CompetitorPrice,
  MarketSnapshot,
  PriceRecommendation,
  Product,
  Strategy,
} from './types'

const BASE = 'http://localhost:8000'

// Generic fetch wrapper — throws on non-2xx with the backend's detail message
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const detail = (body as { detail?: string | Array<{ msg: string }> }).detail
    const message =
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail) && detail.length > 0
          ? detail.map((d) => d.msg.replace(/^Value error,\s*/i, '')).join(' / ')
          : `HTTP ${res.status}`
    throw new Error(message)
  }
  return res.json() as Promise<T>
}

// ─── Products ─────────────────────────────────────────────────────────────────

export const api = {
  // Products
  getProducts: (activeOnly = false) =>
    request<Product[]>(`/products${activeOnly ? '?active_only=true' : ''}`),

  createProduct: (data: unknown) =>
    request<Product>('/products', { method: 'POST', body: JSON.stringify(data) }),

  updateProduct: (id: number, data: unknown) =>
    request<Product>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Recommendations
  getRecommendation: (productId: number) =>
    request<PriceRecommendation>(`/recommendations/${productId}`),

  applyRecommendation: (productId: number) =>
    request<PriceRecommendation>(`/recommendations/${productId}/apply`, { method: 'POST' }),

  // Competitors
  getCompetitors: (productId?: number) =>
    request<Competitor[]>(
      `/competitors${productId != null ? `?product_id=${productId}` : ''}`
    ),

  createCompetitor: (data: unknown) =>
    request<Competitor>('/competitors', { method: 'POST', body: JSON.stringify(data) }),

  recordCompetitorPrice: (data: unknown) =>
    request<CompetitorPrice>('/competitors/prices', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Strategies
  getStrategies: () => request<Strategy[]>('/strategies'),

  createStrategy: (data: unknown) =>
    request<Strategy>('/strategies', { method: 'POST', body: JSON.stringify(data) }),

  deleteProduct: (id: number) =>
    request<{ message: string }>(`/products/${id}`, { method: 'DELETE' }),

  // Scraper
  scrapeProduct: (id: number) =>
    request<{ product_name: string; scraped: number; items_found: number }>(
      `/scraper/products/${id}`,
      { method: 'POST' }
    ),

  scrapeAll: () =>
    request<{ total_products: number; total_scraped: number }>(
      '/scraper/all',
      { method: 'POST' }
    ),

  getMarketSnapshot: (id: number) =>
    request<MarketSnapshot>(`/scraper/market/${id}`),

  updatePrice: (id: number, price: number) =>
    request<Product>(`/products/${id}/price`, {
      method: 'PATCH',
      body: JSON.stringify({ price }),
    }),

  scraperStatus: () =>
    request<{ configured: boolean; interval_hours: number; scheduler_running: boolean; message: string }>(
      '/scraper/status'
    ),

  updateScraperInterval: (hours: number) =>
    request<{ interval_hours: number; message: string }>('/scraper/interval', {
      method: 'PATCH',
      body: JSON.stringify({ hours }),
    }),

  assignStrategy: (data: unknown) =>
    request('/strategies/assign', { method: 'POST', body: JSON.stringify(data) }),
}

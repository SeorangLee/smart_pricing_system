// ─── Product ──────────────────────────────────────────────────────────────────

export interface Product {
  id: number
  name: string
  sku: string
  description: string | null
  category: string | null
  base_cost: number
  current_price: number
  min_price: number
  max_price: number
  is_active: number
  created_at: string
  updated_at: string
}

// ─── Competitor ───────────────────────────────────────────────────────────────

export interface Competitor {
  id: number
  product_id: number
  name: string
  url: string | null
  description: string | null
  is_active: number
  created_at: string
  updated_at: string
}

export interface CompetitorPrice {
  id: number
  competitor_id: number
  price: number
  notes: string | null
  recorded_at: string
}

// ─── Strategy ─────────────────────────────────────────────────────────────────

export type StrategyType = 'COMPETITIVE' | 'COST_PLUS' | 'TIME_BASED' | 'DEMAND_BASED'

export interface Strategy {
  id: number
  name: string
  description: string | null
  strategy_type: StrategyType
  config: Record<string, unknown>
  is_active: number
  created_at: string
  updated_at: string
}

// ─── Market Snapshot ──────────────────────────────────────────────────────────

export interface MarketItem {
  mall_name: string
  price: number
  link: string
  title: string
  image: string
}

export interface MarketSnapshot {
  product_id: number
  product_name: string
  search_query: string
  my_price: number
  market_lowest: number | null
  difference: number | null   // 양수 = 내가 더 비쌈, 음수 = 내가 더 쌈
  total_found: number
  results: MarketItem[]
}

// ─── Recommendation ───────────────────────────────────────────────────────────

export interface CompetitorPriceInfo {
  competitor_id: number
  competitor_name: string
  price: number
  recorded_at: string
}

export interface PriceRecommendation {
  product_id: number
  product_name: string
  product_sku: string
  current_price: number
  recommended_price: number
  price_difference: number
  price_difference_pct: number
  min_price: number
  max_price: number
  strategy_applied: string | null
  strategy_type: string | null
  reasoning: string
  competitor_data: CompetitorPriceInfo[]
  generated_at: string
}

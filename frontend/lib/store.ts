import { create } from 'zustand'
import type { Product, PriceRecommendation } from './types'

interface AppState {
  products: Product[]
  recommendations: Record<number, PriceRecommendation>

  setProducts: (products: Product[]) => void
  addProduct: (product: Product) => void
  updateProduct: (product: Product) => void
  deleteProduct: (id: number) => void
  setRecommendation: (id: number, rec: PriceRecommendation) => void
  updateProductPrice: (id: number, newPrice: number) => void
}

export const useStore = create<AppState>((set) => ({
  products: [],
  recommendations: {},

  setProducts: (products) => set({ products }),

  addProduct: (product) =>
    set((s) => ({ products: [...s.products, product] })),

  updateProduct: (product) =>
    set((s) => ({
      products: s.products.map((p) => (p.id === product.id ? product : p)),
    })),

  deleteProduct: (id) =>
    set((s) => ({
      products: s.products.filter((p) => p.id !== id),
      recommendations: Object.fromEntries(
        Object.entries(s.recommendations).filter(([k]) => Number(k) !== id)
      ),
    })),

  setRecommendation: (id, rec) =>
    set((s) => ({ recommendations: { ...s.recommendations, [id]: rec } })),

  updateProductPrice: (id, newPrice) =>
    set((s) => ({
      products: s.products.map((p) =>
        p.id === id ? { ...p, current_price: newPrice } : p
      ),
    })),
}))

export type Product = {
  id: number
  name: string
  size_mm: string | null
  unit_price: number | null
  alias: string | null
  count_per_strand: number | null
  cost_per_bead: number | null
  retail_per_bead: number | null
  single_bead_price: number | null
  ten_bead_price: number | null
  created_at: string
  updated_at: string
}

export type Purchase = {
  id: string
  product_id: number
  quantity: number
  unit_cost: number
  purchased_at: string
  memo: string | null
  created_at: string
}

export type BraceletDesign = {
  id: string
  name: string
  memo: string | null
  version: number
  cost_total: number | null
  markup_rate: number | null
  rounding_note: string | null
  price: number | null
  price_reasoning: string | null
  priced_by: string | null
  priced_at: string
  created_at: string
  updated_at: string
}

export type DesignItem = {
  id: string
  design_id: string
  product_id: number | null
  product_name: string
  size_mm: string | null
  quantity: number
  unit_cost: number
  subtotal: number
}

export type PriceHistory = {
  id: string
  design_id: string
  old_price: number | null
  new_price: number | null
  old_markup_rate: number | null
  new_markup_rate: number | null
  reason: string | null
  changed_by: string | null
  changed_at: string
}

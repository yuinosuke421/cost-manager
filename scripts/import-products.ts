import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

async function importProducts() {
  const csvPath = path.join(__dirname, 'products.csv')
  const csvText = fs.readFileSync(csvPath, 'utf-8')
  const lines = csvText.split('\n').filter(Boolean)

  const products = lines.slice(1).map(line => {
    const cols = line.split('\t')
    const id = parseInt(cols[0])
    if (isNaN(id) || id === 0) return null
    return {
      id,
      name: cols[1]?.trim() || '',
      size_mm: cols[2]?.trim() || null,
      unit_price: parseFloat(cols[3]) || null,
      alias: cols[4]?.trim() || null,
      count_per_strand: parseFloat(cols[5]) || null,
      cost_per_bead: parseFloat(cols[6]) || null,
      retail_per_bead: parseFloat(cols[7]) || null,
      single_bead_price: parseFloat(cols[8]) || null,
      ten_bead_price: parseFloat(cols[9]) || null,
    }
  }).filter(Boolean)

  const { error } = await supabase
    .from('products')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .upsert(products as any[], { onConflict: 'id' })

  if (error) {
    console.error('インポートエラー:', error)
  } else {
    console.log(`${products.length}件の商品データをインポートしました`)
  }
}

importProducts()

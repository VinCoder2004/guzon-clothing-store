import { supabase, supabaseConfigured } from './supabase'

/**
 * Load the customer-safe catalog and group database SKU rows into customer-facing cards.
 * A card represents one product style and color; each size remains a real database variant.
 * Different colors remain separate cards so they can use different product photographs.
 */
export async function loadStorefrontCatalog() {
  if (!supabaseConfigured || !supabase) {
    throw new Error('Supabase environment variables are not configured.')
  }

  const { data, error } = await supabase.rpc('storefront_list_catalog')
  if (error) throw new Error(`Could not load the live product catalog: ${error.message}`)

  const rows = Array.isArray(data?.products) ? data.products : []
  const groups = new Map()

  for (const row of rows) {
    const name = row.product_name || 'Clothing item'
    const category = row.category_name || 'Clothing'
    const color = row.color || '—'
    const normalized = value => String(value ?? '').trim().toLocaleLowerCase()

    // The current RPC does not expose SKU. Name + category + color groups the size rows
    // for each seeded style without combining different color options.
    const key = [normalized(name), normalized(category), normalized(color)].join('::')
    const size = row.size || 'One size'

    if (!groups.has(key)) {
      groups.set(key, {
        id: `catalog:${key}`,
        name,
        category,
        price: Number(row.selling_price || 0),
        oldPrice: null,
        color,
        tag: '',
        image: row.image_url || '',
        description: row.description || '',
        inStock: false,
        variants: [],
      })
    }

    const group = groups.get(key)
    const variantId = row.product_id
    const alreadyAdded = group.variants.some(variant => variant.id === variantId)
    if (variantId && !alreadyAdded) {
      group.variants.push({
        id: variantId,
        size,
        price: Number(row.selling_price || 0),
        inStock: Boolean(row.in_stock),
      })
    }
    group.inStock = group.inStock || Boolean(row.in_stock)
    if (!group.image && row.image_url) group.image = row.image_url
    if (!group.description && row.description) group.description = row.description
  }

  const sizeRank = size => {
    const apparelOrder = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'ONE SIZE']
    const text = String(size ?? '').trim().toUpperCase()
    const index = apparelOrder.indexOf(text)
    if (index >= 0) return index
    const numeric = Number(text)
    return text && Number.isFinite(numeric) ? 100 + numeric : 50
  }

  return [...groups.values()].map(group => {
    group.variants.sort((a, b) => sizeRank(a.size) - sizeRank(b.size))
    group.sizes = [...new Set(group.variants.map(variant => variant.size))]
    return group
  })
}

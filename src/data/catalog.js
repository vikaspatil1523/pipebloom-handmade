// The website's live data. Reads from Supabase when it is connected; otherwise
// uses the files products.js and storeConfig.js exactly as before.
import { useSyncExternalStore } from 'react'
import { products as fileProducts, categories as fileCategories } from './products.js'
import { storeConfig, refreshName } from './storeConfig.js'

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
export const connected = Boolean(SUPABASE_URL && SUPABASE_KEY)

const CACHE = 'pipebloom-catalog'
export let products = connected ? [] : fileProducts
export let categories = connected ? [] : fileCategories
let state = { ready: !connected, version: 0 }
const listeners = new Set()

const publish = () => {
  state = { ready: true, version: state.version + 1 }
  listeners.forEach((l) => l())
}

// Database row -> the product shape the website already uses.
export function toProduct(row, categoryName) {
  const price = row.price == null ? null : Number(row.price)
  const original = row.original_price == null ? null : Number(row.original_price)
  return {
    id: row.slug,
    sku: row.sku,
    name: row.name,
    category: categoryName || '',
    price: original ?? price,
    discountPrice: original ? price : null,
    description: row.description,
    image: row.main_image,
    imagePosition: '50% 50%',
    gallery: row.gallery_images || [],
    instagramUrl: '',
    colours: row.colours || [],
    inStock: row.stock_status === 'sold_out' || row.stock_quantity === 0 ? false : row.stock_status === 'in_stock' ? true : null,
    isBestSeller: row.is_best_seller,
    isNewArrival: row.is_new_arrival,
    featured: row.is_featured,
  }
}

function apply({ rows, cats, settings: s }) {
  const names = Object.fromEntries(cats.map((c) => [c.id, c.name]))
  products = rows.map((r) => toProduct(r, names[r.category_id]))
  categories = cats.map((c) => ({
    name: c.name,
    image: c.image || products.find((p) => p.category === c.name)?.image || '',
  })).filter((c) => c.image) // a category appears once it has a photo or a published product
  if (s) {
    const words = s.brand_name.trim().split(/\s+/)
    storeConfig.brandSubline = words.length > 1 ? words.pop() : ''
    storeConfig.brandName = words.join(' ')
    Object.assign(storeConfig, {
      whatsappNumber: s.whatsapp_number,
      instagramUrl: s.instagram_url,
      instagramPosts: s.instagram_posts || [],
      offers: (s.offer_banners || []).filter((o) => o?.image),
      popup: s.popup_banner || {},
      instagramHandle: '@' + (s.instagram_url.split('instagram.com/')[1] || '').split(/[/?]/)[0],
      contactEmail: s.contact_email,
      announcements: s.announcements,
      freeShippingAbove: s.free_shipping_above,
      logo: s.logo,
    })
    storeConfig.hero = [{ ...storeConfig.hero[0], heading: s.hero_heading, highlight: s.hero_highlight, description: s.hero_description, image: s.hero_image, mobileImage: s.hero_image_mobile || '' }]
    refreshName()
  }
}

async function get(path) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_KEY },
    signal: AbortSignal.timeout?.(8000),
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`Catalogue request failed (${response.status})`)
  return response.json()
}

async function getAllProducts() {
  const all = []
  for (let from = 0; ; from += 1000) {
    const page = await get(`products?select=*&published=eq.true&order=display_order.asc,created_at.desc&limit=1000&offset=${from}`)
    all.push(...page)
    if (page.length < 1000) return all
  }
}

export async function loadCatalog() {
  if (!connected) return
  try {
    const [rows, cats, settings] = await Promise.all([
      getAllProducts(),
      get('categories?select=*&order=display_order.asc,name.asc'),
      get('store_settings?select=*&id=eq.1'),
    ])
    const data = { rows, cats, settings: settings[0] }
    apply(data)
    try { localStorage.setItem(CACHE, JSON.stringify(data)) } catch { /* private mode */ }
  } catch (error) {
    console.warn(error)
    // Keep the cached copy if we have one, otherwise show the built-in catalogue.
    if (!state.ready) { products = fileProducts; categories = fileCategories }
  }
  publish()
}

// Returning visitors see the last copy instantly while fresh data loads.
if (connected) {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE))
    if (cached) { apply(cached); state = { ready: true, version: 1 } }
  } catch { /* ignore a damaged cache */ }
}

const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener) }
export const useCatalog = () => useSyncExternalStore(subscribe, () => state)

// Home and collection pages: available items first, otherwise your chosen order.
export const collection = (flag) =>
  products.filter((p) => p[flag]).sort((a, b) => (a.inStock === false) - (b.inStock === false))

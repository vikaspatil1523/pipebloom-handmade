import { db } from './supabase.js'
import { asset } from '../utils/format.js'

const BUCKET = 'products'

const unwrap = ({ data, error }) => {
  if (error) throw new Error(friendly(error))
  return data
}
function friendly(error) {
  const text = error.message || 'Something went wrong.'
  if (error.code === '23505') return /sku/.test(text) ? 'That Product ID is already used.' : /slug/.test(text) ? 'That web address (slug) is already used.' : 'That name is already used.'
  if (error.code === '23503') return 'This category still has products. Move them to another category first.'
  if (/original_above_price/.test(text)) return 'Original price must be higher than the price.'
  if (/published_needs_photo/.test(text)) return 'Add a main photo before publishing.'
  if (error.code === '42501' || /row-level security/i.test(text)) return 'Your account does not have permission to do that.'
  return text
}
// An update or delete blocked by the security rules returns no rows, so check.
const changed = (result) => {
  const rows = unwrap(result)
  if (!rows?.length) throw new Error('Nothing was changed. Please sign in again and retry.')
  return rows
}

export const slugify = (text) => text.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export async function loadAll() {
  const [products, categories, settings, payment, print] = await Promise.all([
    db.from('products').select('*').order('display_order').order('created_at', { ascending: false }).limit(1000),
    db.from('categories').select('*').order('display_order').order('name'),
    db.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    db.from('payment_settings').select('qr_image').eq('id', 1).maybeSingle(), // empty until 03_payments.sql is run
    db.from('print_products').select('*').order('display_order').order('created_at'), // empty until 05 is run
  ])
  return { products: unwrap(products), categories: unwrap(categories), settings: unwrap(settings), payment: payment.data, print: print.data }
}

export const createProduct = async (row) => unwrap(await db.from('products').insert(row).select().single())
export const updateProduct = async (id, values) => changed(await db.from('products').update(values).eq('id', id).select())[0]
export const deleteProduct = async (id) => changed(await db.from('products').delete().eq('id', id).select())
export const saveCategory = async (id, values) =>
  changed(await (id ? db.from('categories').update(values).eq('id', id) : db.from('categories').insert(values)).select())
export const deleteCategory = async (id) => changed(await db.from('categories').delete().eq('id', id).select())
export const saveSettings = async (values) =>
  changed(await db.from('store_settings').update({ ...values, updated_at: new Date().toISOString() }).eq('id', 1).select())

// ---------- Images ----------
export const imageUrl = (path) => (path ? asset(path) : '')
export const publicUrl = (path) => db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
export const storagePath = (url) => url?.split(`/storage/v1/object/public/${BUCKET}/`)[1] || null

export async function uploadImage(blob, folder, name) {
  const ext = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' }[blob.type]
  const path = `${folder}/${slugify(name).slice(0, 50) || 'photo'}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  unwrap(await db.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }))
  return publicUrl(path)
}

export async function listImages() {
  const files = []
  for (const folder of ['items', 'branding']) {
    for (let offset = 0; ; offset += 100) {
      const page = unwrap(await db.storage.from(BUCKET).list(folder, { limit: 100, offset, sortBy: { column: 'created_at', order: 'desc' } }))
      files.push(...page.filter((f) => f.id).map((f) => ({ path: `${folder}/${f.name}`, url: publicUrl(`${folder}/${f.name}`) })))
      if (page.length < 100) break
    }
  }
  return files
}
export async function removeImages(paths) {
  if (!paths.length) return
  const removed = unwrap(await db.storage.from(BUCKET).remove(paths))
  if (!removed.length) throw new Error('The photo could not be deleted. Please sign in again and retry.')
}

// Where each photo is shown, so that one in use is never deleted.
export function imageUses({ products, categories, settings, payment, print }) {
  const uses = new Map()
  const add = (url, label) => url && uses.set(url, [...(uses.get(url) || []), label])
  products.forEach((p) => [p.main_image, ...p.gallery_images].forEach((u) => add(u, p.name)))
  categories.forEach((c) => add(c.image, `${c.name} category`))
  add(settings?.hero_image, 'Homepage banner')
  add(settings?.hero_image_mobile, 'Mobile banner')
  add(settings?.logo, 'Logo')
  settings?.offer_banners?.forEach((o) => [o.image, o.mobile].forEach((u) => add(u, 'Offer banner')))
  add(settings?.popup_banner?.image, 'Popup banner')
  settings?.instagram_posts?.forEach((u) => add(u, 'Instagram photos'))
  add(payment?.qr_image, 'UPI QR code')
  products.forEach((p) => (p.colours || []).forEach((c) => add(c.image, `${p.name} (${c.name})`)))
  print?.forEach((p) => [p.image, ...(p.gallery || [])].forEach((u) => add(u, p.name)))
  return uses
}

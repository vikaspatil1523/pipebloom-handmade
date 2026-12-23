// Runs before every build and explains mistakes in plain English.
// A failed check stops the deploy, so your live website stays unchanged.
import { existsSync, readdirSync } from 'node:fs'
import { dirname, basename, join } from 'node:path'
import { products, categories } from '../src/data/products.js'
import { storeConfig } from '../src/data/storeConfig.js'

const errors = []
// Case-sensitive check: GitHub Pages treats Photo.JPG and photo.jpg as different files.
const checkImage = (path, where) => {
  if (!path || /^https?:\/\//.test(path)) return
  const full = join('public', path)
  if (!existsSync(dirname(full)) || !readdirSync(dirname(full)).includes(basename(full)))
    errors.push(`${where}: image "public/${path}" not found (check spelling and capital letters)`)
}

const ids = new Set()
const names = categories.map((c) => c.name)
for (const p of products) {
  const where = `Product "${p.name || p.id}"`
  if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) errors.push(`${where}: id must use only a-z, 0-9 and -`)
  if (ids.has(p.id)) errors.push(`${where}: id "${p.id}" is used twice`)
  ids.add(p.id)
  if (!p.name) errors.push(`${where}: name is missing`)
  if (p.price != null && !(p.price > 0)) errors.push(`${where}: price must be a number above 0 (no quotes, no ₹) or null`)
  if (p.discountPrice != null && !(p.discountPrice > 0 && p.discountPrice < p.price))
    errors.push(`${where}: discountPrice must be lower than price, or null`)
  if (!names.includes(p.category)) errors.push(`${where}: category "${p.category}" is not in the categories list`)
  checkImage(p.image, where)
  ;(p.gallery || []).forEach((g) => checkImage(g, where))
}
categories.forEach((c) => checkImage(c.image, `Category "${c.name}"`))
checkImage(storeConfig.logo, 'Logo')
checkImage(storeConfig.story.image, 'Story')
storeConfig.hero.forEach((s, i) => checkImage(s.image, `Hero slide ${i + 1}`))
if (storeConfig.whatsappNumber && !/^\d{10,15}$/.test(storeConfig.whatsappNumber))
  errors.push('whatsappNumber must be digits only, with country code (e.g. 91XXXXXXXXXX)')

// Refuse to publish a secret database key inside the public website.
const key = process.env.VITE_SUPABASE_ANON_KEY || ''
let role = ''
try { role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role } catch { /* not a JWT */ }
if (key.startsWith('sb_secret_') || role === 'service_role')
  errors.push('VITE_SUPABASE_ANON_KEY holds a SECRET key. Use the publishable (or "anon") key instead, and replace the secret key in Supabase.')

if (errors.length) {
  console.error('\nPlease fix these:\n- ' + errors.join('\n- ') + '\n')
  process.exit(1)
}
console.log(`Store data OK: ${products.length} products.`)
if (!storeConfig.whatsappNumber) console.log('::warning::WhatsApp number is empty, so customers cannot order yet.')

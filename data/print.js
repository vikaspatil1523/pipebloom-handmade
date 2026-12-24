// Print categories and the questions asked for each. Products, photos and prices come from Admin.
import { useEffect, useState } from 'react'
import { SUPABASE_URL, SUPABASE_KEY, connected } from './catalog.js'

export const PRINT_CATEGORIES = [
  { slug: 'instagram-cards', name: 'Instagram Cards', blurb: 'Cards that send customers straight to your page.' },
  { slug: 'visiting-cards', name: 'Visiting Cards', blurb: 'Standard and premium cards for you and your team.' },
  { slug: 'sunboard', name: 'Sunboard Printing', blurb: 'Signs and displays in the size you need.' },
  { slug: 'flyers', name: 'Flyers & Brochures', blurb: 'Share offers, menus and catalogues.' },
  { slug: 'custom', name: 'Custom Printing', blurb: 'Something else in mind? Tell us about it.' },
  { slug: 'bulk', name: 'Bulk Printing Orders', blurb: 'Large quantities for businesses and events.' },
]
export const categoryOf = (slug) => PRINT_CATEGORIES.find((c) => c.slug === slug)

const pick = (key, label, options) => ({ key, label, options, required: true })
const text = (key, label, extra = {}) => ({ key, label, ...extra })
const qty = text('quantity', 'Quantity', { type: 'number', required: true })
const sides = pick('sides', 'Printing sides', ['Single side', 'Both sides'])
const finish = pick('finish', 'Finish', ['Matte', 'Glossy'])
const artwork = pick('artwork', 'Design', ['I have an existing design', 'I need a new design'])

export const FIELDS = {
  'instagram-cards': [qty, text('size', 'Card size', { placeholder: 'e.g. 3.5 × 2 inches', required: true }), sides,
    text('paper', 'Paper quality', { required: true }), finish, pick('qr', 'QR code on the card', ['Yes', 'No']), artwork],
  'visiting-cards': [pick('quantity', 'Quantity', ['100', '200', '500', '1000']), pick('type', 'Card type', ['Standard', 'Premium']), sides,
    text('paper', 'Paper type', { required: true }), finish, text('size', 'Custom size (leave empty for standard)'), artwork],
  sunboard: [text('width', 'Width', { type: 'number', required: true }), text('height', 'Height', { type: 'number', required: true }),
    pick('unit', 'Unit', ['Inches', 'Feet']), text('thickness', 'Thickness', { placeholder: 'e.g. 3 mm, 5 mm', required: true }),
    text('printing', 'Printing type', { required: true }), qty, pick('place', 'Where will it be used', ['Indoor', 'Outdoor']), artwork],
  flyers: [text('size', 'Size', { placeholder: 'e.g. A5, A4', required: true }), qty, sides, text('paper', 'Paper type', { required: true }),
    text('gsm', 'GSM (paper thickness)', { placeholder: 'e.g. 130', required: true }), pick('finish', 'Finish', ['Matte', 'Glossy', 'No lamination']),
    pick('fold', 'Fold type', ['No fold', 'Half fold', 'Tri fold', 'Z fold']), artwork],
  custom: [text('item', 'What do you want printed?', { required: true }), qty, text('size', 'Size'), text('material', 'Material'),
    text('notes', 'Describe your requirement', { type: 'textarea', required: true }), artwork],
  bulk: [text('item', 'Printing product', { required: true }), qty, text('size', 'Required size', { required: true }),
    text('material', 'Material', { required: true }), text('location', 'Delivery location', { required: true }),
    text('date', 'Preferred delivery date', { type: 'date', required: true }), artwork,
    text('notes', 'Custom requirements', { type: 'textarea' })],
}

export function usePrintProducts() {
  const [items, setItems] = useState(connected ? null : [])
  useEffect(() => {
    if (!connected) return
    const headers = { apikey: SUPABASE_KEY, ...(SUPABASE_KEY.startsWith('sb_') ? {} : { Authorization: `Bearer ${SUPABASE_KEY}` }) }
    fetch(`${SUPABASE_URL}/rest/v1/print_products?select=*&published=eq.true&order=display_order,created_at`, { headers })
      .then((r) => (r.ok ? r.json() : []))
      .then(setItems)
      .catch(() => setItems([]))
  }, [])
  return items
}

import { storeConfig, fullName } from '../data/storeConfig.js'
import { money, priceOf } from './format.js'

export const hasWhatsApp = /^\d{10,15}$/.test(storeConfig.whatsappNumber)

export const whatsappLink = (message) =>
  `https://wa.me/${storeConfig.whatsappNumber}?text=${encodeURIComponent(message)}`

export function orderMessage(lines, total, customer) {
  const items = lines
    .map((l, i) => {
      const price = priceOf(l.product)
      const cost = price == null ? 'price to be confirmed' : `${money(price)} = ${money(price * l.qty)}`
      return `${i + 1}. ${l.product.name}\n    Qty: ${l.qty} × ${cost}`
    })
    .join('\n')
  const unpriced = lines.some((l) => priceOf(l.product) == null)
  const free = storeConfig.freeShippingAbove > 0 && total >= storeConfig.freeShippingAbove
  return [
    `*New order – ${fullName}*`,
    '',
    items,
    '',
    unpriced ? `*Total: to be confirmed*${total ? ` (priced items: ${money(total)})` : ''}` : `*Total: ${money(total)}*`,
    free ? 'Shipping: Free' : 'Shipping: to be confirmed',
    '',
    `Name: ${customer.name}`,
    `Phone: ${customer.phone}`,
    `Address: ${customer.address}`,
    `PIN code: ${customer.pincode}`,
    customer.note ? `Note: ${customer.note}` : null,
    '',
    'Please confirm availability and payment details.',
  ].filter((line) => line !== null).join('\n')
}

// Opens WhatsApp for general messages; returns false if no number is set yet.
export function openWhatsApp(message) {
  if (!hasWhatsApp) return false
  window.open(whatsappLink(message), '_blank', 'noopener,noreferrer')
  return true
}

export const productMessage = (product) => {
  const price = priceOf(product)
  return [
    `Hello ${fullName}! I'd like to order: ${product.name}`,
    price == null ? 'Please tell me the price and availability.' : `Price: ${money(price)}. Please confirm availability.`,
    product.instagramUrl || null,
  ].filter(Boolean).join('\n')
}

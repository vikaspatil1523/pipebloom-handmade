import { storeConfig } from '../data/storeConfig.js'
import { money, priceOf } from './format.js'

export const hasWhatsApp = /^\d{10,15}$/.test(storeConfig.whatsappNumber)

export const whatsappLink = (message) =>
  `https://wa.me/${storeConfig.whatsappNumber}?text=${encodeURIComponent(message)}`

export function orderMessage(lines, total, customer) {
  const items = lines
    .map((l, i) => `${i + 1}. ${l.product.name}\n    Qty: ${l.qty} × ${money(priceOf(l.product))} = ${money(priceOf(l.product) * l.qty)}`)
    .join('\n')
  const free = storeConfig.freeShippingAbove > 0 && total >= storeConfig.freeShippingAbove
  return [
    `*New order – ${storeConfig.brandName} ${storeConfig.brandSubline}*`,
    '',
    items,
    '',
    `*Total: ${money(total)}*`,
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

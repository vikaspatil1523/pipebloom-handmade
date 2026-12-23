import { storeConfig, fullName } from '../data/storeConfig.js'
import { money, priceOf } from './format.js'

export const hasWhatsApp = () => /^\d{10,15}$/.test(storeConfig.whatsappNumber)

export const whatsappLink = (message) =>
  `https://wa.me/${storeConfig.whatsappNumber}?text=${encodeURIComponent(message)}`

const rupees = (value) => (value == null ? 'To be confirmed' : money(value))

const itemBlock = (product, qty) => {
  const price = priceOf(product)
  return [
    `Product: ${product.name}`,
    ...(product.sku ? [`Product ID: ${product.sku}`] : []),
    `Quantity: ${qty}`,
    `Price: ${rupees(price)}`,
    `Total: ${rupees(price == null ? null : price * qty)}`,
  ].join('\n')
}

const compose = (body) =>
  [`Hello ${fullName}!`, 'I would like to order:', ...body, 'Please share the ordering and delivery details.'].join('\n')

export const productMessage = (product, qty = 1) => compose([itemBlock(product, qty)])

// lines = cart items; customer is added when the order form has been filled in.
export function orderMessage(lines, total, customer) {
  const body = [lines.map((l) => itemBlock(l.product, l.qty)).join('\n\n')]
  if (lines.length > 1) {
    const unpriced = lines.some((l) => priceOf(l.product) == null)
    body.push('', `Grand total: ${unpriced ? 'To be confirmed' : money(total)}`)
  }
  if (customer) {
    body.push(
      '',
      `Name: ${customer.name}`,
      `Phone: ${customer.phone}`,
      `Address: ${customer.address}`,
      `PIN code: ${customer.pincode}`,
    )
    if (customer.note) body.push(`Note: ${customer.note}`)
    body.push('')
  }
  return compose(body)
}

// Opens WhatsApp for general messages; returns false if no number is set yet.
export function openWhatsApp(message) {
  if (!hasWhatsApp()) return false
  window.open(whatsappLink(message), '_blank', 'noopener,noreferrer')
  return true
}

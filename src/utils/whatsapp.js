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

const optionLines = (options = {}) => Object.entries(options).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`)
export const productMessage = (product, qty = 1, options) => compose([[itemBlock(product, qty), ...optionLines(options)].join('\n')])

// lines = cart items; customer is added when the order form has been filled in.
export function orderMessage(lines, total, customer, delivery) {
  const body = [lines.map((l) => [itemBlock(l.product, l.qty), ...optionLines(l.options)].join('\n')).join('\n\n')]
  if (delivery) {
    body.push('', `Product Subtotal: ${delivery.subtotal == null ? 'To be confirmed' : money(delivery.subtotal)}`,
      ...(delivery.km == null ? [] : [`Delivery Distance: ${delivery.km} km`]),
      `Delivery Charges: ${money(delivery.charge)}`,
      `Grand Total: ${delivery.subtotal == null ? 'To be confirmed' : money(delivery.subtotal + delivery.charge)}`)
  } else if (lines.length > 1) {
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

export const supportMessage = (order, status) =>
  [`Hello ${fullName}!`, `I need help with order ${order.order_no}.`, `Payment status shown: ${status}`, `Total: ${money(order.total)}`].join('\n')

export const trackHelpMessage = (orderNo) => `Hello ${fullName}!\nPlease share an update on my order ${orderNo}.`

export const printMessage = (o) => [
  `Hello ${fullName}!`,
  { order: 'I want to place a print order.', quote: 'Please send me a custom quote.', bulk: 'Bulk printing enquiry.' }[o.kind],
  ...(o.ref ? [`Reference: ${o.ref}`] : []),
  '',
  `Product: ${o.product}`,
  ...o.details.map(([k, v]) => `${k}: ${v}`),
  ...(o.price ? [`Price shown: ${o.price}`] : []),
  ...(o.fileState ? [`Design file: ${o.fileState}`] : []),
  ...(o.link ? [`Design link: ${o.link}`] : []),
  '',
  `Name: ${o.name}`,
  ...(o.business ? [`Business: ${o.business}`] : []),
  `WhatsApp number: ${o.phone}`,
  ...(o.email ? [`Email: ${o.email}`] : []),
].join('\n')

export const upiPaidMessage = (product, qty, options, total, order, delivery) => [
  `Hello ${fullName}!`,
  'I have paid by UPI. Please check and confirm my order.',
  '',
  itemBlock(product, qty),
  ...optionLines(options),
  ...(delivery ? [...(delivery.km == null ? [] : [`Delivery Distance: ${delivery.km} km`]), `Delivery Charges: ₹${delivery.charge}`] : []),
  `Amount paid (with delivery): ₹${total}`,
  ...(order ? [`Order ID: ${order.order_no}`, `UTR: ${order.utr}`] : []),
  '',
  `My name: ${order?.name || ''}`,
  `Delivery address: ${delivery?.address || ''}`,
  `PIN code: ${delivery?.pincode || ''}`,
].join('\n')

// Order saved on the website and paid (or claimed paid) by UPI. Never says "paid".
export function upiOrderMessage(order) {
  const c = order.customer
  return [
    `Hello ${fullName}!`,
    'I have placed an order and sent a UPI payment.',
    `Order ID: ${order.order_no}`,
    '',
    ...order.items.flatMap((i) => [
      `Product: ${i.name}`, `Product ID: ${i.sku}`,
      ...Object.entries(i.options || {}).map(([k, v]) => `${k}: ${v}`),
      ...(i.description ? [`Description: ${i.description}`] : []),
      `Quantity: ${i.qty}`, `Price: ${money(Number(i.unit_price))}`, '',
    ]),
    `Delivery charge: ${money(Number(order.delivery_charge))}`,
    `Total amount: ${money(Number(order.total))}`,
    'Payment method: Direct UPI',
    'Payment status: Pending Verification',
    `UTR / Transaction ID: ${order.utr || (order.hasScreenshot ? 'Screenshot uploaded' : 'Not given')}`,
    '',
    `Name: ${c.name}`, `Phone: ${c.phone}`, `Address: ${c.address}`, `PIN code: ${c.pincode}`,
    ...(c.note ? [`Note: ${c.note}`] : []),
  ].join('\n')
}

// Opens WhatsApp for general messages; returns false if no number is set yet.
export function openWhatsApp(message) {
  if (!hasWhatsApp()) return false
  window.open(whatsappLink(message), '_blank', 'noopener,noreferrer')
  return true
}

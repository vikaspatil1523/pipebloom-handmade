// Talks to the database for checkout. No secret keys: only the public key is used.
import { useEffect, useState } from 'react'
import { SUPABASE_URL, SUPABASE_KEY, connected } from './catalog.js'

async function call(path, body, headers = { 'Content-Type': 'application/json' }) {
  const response = await fetch(SUPABASE_URL + path, {
    method: body ? 'POST' : 'GET',
    // Older "anon" keys are also sent as a bearer token; new publishable keys must not be.
    headers: { apikey: SUPABASE_KEY, ...(SUPABASE_KEY.startsWith('sb_') ? {} : { Authorization: `Bearer ${SUPABASE_KEY}` }), ...headers },
    body,
    signal: AbortSignal.timeout?.(25000),
    cache: 'no-store',
  }).catch(() => { throw new Error('Could not reach the server. Check your internet and try again.') })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.message || 'Something went wrong. Please try again.')
  return data
}

export const rpc = (name, args) => call(`/rest/v1/rpc/${name}`, JSON.stringify(args))
export const createUpiOrder = (requestId, customer, items) => rpc('create_upi_order', { p_request_id: requestId, p_customer: customer, p_items: items })
export const submitUpiPayment = (token, utr, screenshot) => rpc('submit_upi_payment', { p_token: token, p_utr: utr, p_screenshot: screenshot })

export const createQuickUpiOrder = (requestId, name, phone, utr, items, delivery) => rpc('create_quick_upi_order', { p_request_id: requestId, p_name: name, p_phone: phone, p_utr: utr, p_items: items, ...(delivery ? { p_delivery: delivery } : {}) })

// Cashfree: everything goes through our server function. The website never holds Cashfree keys.
export const gateway = (action, data = {}) => call('/functions/v1/cashfree', JSON.stringify({ action, ...data }))

// Print enquiries are saved so they show in Admin; artwork goes to private storage.
export const createPrintOrder = (requestId, details) => rpc('create_print_order', { p_request_id: requestId, p: details })
export async function uploadArtwork(token, file) {
  const ext = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'application/pdf': 'pdf' }[file.type]
  const path = `${token}/${Date.now()}.${ext}`
  await call(`/storage/v1/object/print-artwork/${path}`, file, { 'Content-Type': file.type })
  await rpc('attach_artwork', { p_token: token, p_path: path })
}

export async function uploadProof(token, blob) {
  const ext = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' }[blob.type]
  const path = `${token}/${Date.now()}.${ext}`
  await call(`/storage/v1/object/payment-proofs/${path}`, blob, { 'Content-Type': blob.type })
  return path
}

// Shared by all product cards so the settings are fetched only once per visit.
let shared
export const loadPaymentSettings = () => (shared ||= (connected ? call('/rest/v1/payment_settings?select=*&id=eq.1') : Promise.resolve([]))
  .then((rows) => rows[0] || { upi_enabled: false })
  .catch(() => { shared = undefined; return { upi_enabled: false } }))

// null while loading; {upi_enabled:false} when payments are not set up.
export function usePaymentSettings() {
  const [settings, setSettings] = useState(connected ? null : { upi_enabled: false })
  useEffect(() => {
    if (!connected) return
    call('/rest/v1/payment_settings?select=*&id=eq.1')
      .then((rows) => setSettings(rows[0] || { upi_enabled: false }))
      .catch(() => setSettings({ upi_enabled: false }))
  }, [])
  return settings
}

// The order being paid is remembered, because phones often reload the page after switching to a UPI app.
const KEY = 'pipebloom-upi-order'
export const readPending = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } }
export const savePending = (order) => { try { order ? localStorage.setItem(KEY, JSON.stringify(order)) : localStorage.removeItem(KEY) } catch { /* private mode */ } }

export const newId = () => crypto.randomUUID?.() ||
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16))

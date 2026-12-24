// Distance delivery: settings, map search and prices. All amounts come from the server.
import { useEffect, useRef, useState } from 'react'
import { SUPABASE_URL, SUPABASE_KEY, connected } from './catalog.js'
import { storeConfig } from './storeConfig.js'

async function call(path, body) {
  const response = await fetch(SUPABASE_URL + path, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(SUPABASE_KEY.startsWith('sb_') ? {} : { Authorization: `Bearer ${SUPABASE_KEY}` }) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout?.(25000),
    cache: 'no-store',
  }).catch(() => { throw new Error('Could not reach the server. Check your internet and try again.') })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw Object.assign(new Error(data?.message || 'Something went wrong. Please try again.'), { status: response.status })
  return data
}

export const mapServer = (action, data = {}) => call('/functions/v1/delivery', { action, ...data })
export const mapServerStatus = () => call('/functions/v1/delivery')

let shared
const loadConfig = () => (shared ||= (connected ? call('/rest/v1/rpc/delivery_public', {}) : Promise.resolve(null))
  .then((c) => {
    if (c?.enabled) storeConfig.freeShippingAbove = c.free_above   // the same free-delivery amount everywhere
    return c || { enabled: false }
  })
  .catch((x) => {
    if (x.status === 404) return { enabled: false }   // the delivery SQL has not been run
    shared = undefined
    return { enabled: false, failed: true }
  }))

// null while loading
export function useDeliveryConfig() {
  const [config, setConfig] = useState(null)
  useEffect(() => { let live = true; loadConfig().then((c) => live && setConfig(c)); return () => { live = false } }, [])
  return config
}

const KEY = 'pipebloom-delivery'
const remembered = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null } }

// The confirmed location belongs to one address: changing the address or PIN removes it.
export function useDelivery({ address, pincode, phone, items }) {
  const config = useDeliveryConfig()
  const at = `${(address || '').trim()}|${(pincode || '').trim()}`
  const [quote, setQuote] = useState(remembered)
  const [price, setPrice] = useState(null)
  const [error, setError] = useState('')
  const [tries, setTries] = useState(0)
  const ticket = useRef(0)
  const current = quote?.at === at ? quote : null
  const enabled = Boolean(config?.enabled)
  const digits = (phone || '').replace(/\D/g, '').slice(-10)
  const basket = JSON.stringify(items.map((i) => [i.slug, i.qty]))
  const request = JSON.stringify([at, digits, basket, current?.quoteId, tries])

  useEffect(() => {
    const mine = ++ticket.current
    setError('')
    if (!enabled || (!current && !/^[6-9]\d{9}$/.test(digits))) { setPrice(null); return }
    const timer = setTimeout(async () => {
      try {
        const [a, p] = [address.trim(), pincode.trim()]
        const result = await call('/rest/v1/rpc/delivery_price', { p_customer: { address: a, pincode: p, phone: digits, quote_id: current?.quoteId }, p_items: items })
        if (mine === ticket.current) setPrice({ ...result, request })
      } catch (x) { if (mine === ticket.current) setError(x.message) }
    }, 250)
    return () => clearTimeout(timer)
  }, [enabled, request])

  const confirm = async (pin) => {
    const { quoteId } = await mapServer('quote', { lat: pin.lat, lng: pin.lng, address: address.trim(), pincode: pincode.trim() })
    const next = { at, quoteId, pin }
    setQuote(next)
    try { sessionStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private mode */ }
  }

  const fresh = price?.request === request ? price : null
  const ready = config != null && !config.failed && (!enabled || fresh?.charge != null)
  return {
    config, enabled, ready, confirm, error,
    price: fresh,
    charge: enabled ? fresh?.charge ?? null : null,
    km: fresh?.km ?? null,
    pin: current?.pin || null,
    refresh: () => setTries((n) => n + 1),
    // Sent with an order; the server checks everything again.
    fields: enabled ? { quote_id: current?.quoteId || '', expected_delivery: fresh?.charge ?? null } : {},
  }
}

// Colour and customisation chosen for each bouquet, and the single item being bought with "Pay Online".
import { useEffect, useState } from 'react'

const KEY = 'pipebloom-options'
const BUY = 'pipebloom-buy-now'
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
let options = read()
const listeners = new Set()

export function setOption(id, key, value) {
  options = { ...options, [id]: { ...options[id], [key]: value } }
  try { localStorage.setItem(KEY, JSON.stringify(options)) } catch { /* private mode */ }
  listeners.forEach((f) => f(options))
}
export function useOptions() {
  const [all, setAll] = useState(options)
  useEffect(() => { listeners.add(setAll); setAll(options); return () => listeners.delete(setAll) }, [])
  return all
}
// A colour that was removed in Admin no longer counts.
export const colourOf = (all, product) => {
  const colour = all[product.id]?.colour || ''
  return product.colours?.length && !product.colours.some((c) => c.name === colour) ? '' : colour.trim()
}
export const describe = (all, product) => ({ 'Selected colour': colourOf(all, product), Customisation: (all[product.id]?.custom || '').trim() })

export const readBuyNow = () => { try { return JSON.parse(sessionStorage.getItem(BUY)) } catch { return null } }
export const saveBuyNow = (item) => { try { sessionStorage.setItem(BUY, JSON.stringify(item)) } catch { /* private mode */ } }

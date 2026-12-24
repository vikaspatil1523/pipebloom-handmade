import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { products, useCatalog } from '../data/catalog.js'
import { priceOf } from '../utils/format.js'

const StoreContext = createContext(null)
export const useStore = () => useContext(StoreContext)
export const findProduct = (id) => products.find((p) => p.id === id)

const CART_KEY = 'pipebloom-cart'
const WISH_KEY = 'pipebloom-wishlist'

const load = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key))
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode */ }
}
// Only ids and quantities are saved, so price edits apply immediately. Removed or
// sold-out products are hidden from the cart (nothing is erased while data loads).
const validItems = (items) => items.filter((i) => typeof i?.id === 'string' && Number.isInteger(i.qty) && i.qty > 0)

export function StoreProvider({ children }) {
  useCatalog() // re-render when fresh products arrive
  const [cart, setCart] = useState(() => validItems(load(CART_KEY)))
  const [savedWishes, setWishlist] = useState(() => load(WISH_KEY))
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef()

  useEffect(() => save(CART_KEY, cart), [cart])
  useEffect(() => save(WISH_KEY, savedWishes), [savedWishes])
  useEffect(() => {
    const sync = (e) => {
      if (e.key === CART_KEY) setCart(validItems(load(CART_KEY)))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const notify = useCallback((message) => {
    setToast(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 3200)
  }, [])

  const addToCart = (id, qty = 1) => {
    if (!findProduct(id) || findProduct(id).inStock === false) return
    setCart((c) =>
      c.some((i) => i.id === id)
        ? c.map((i) => (i.id === id ? { ...i, qty: Math.min(i.qty + qty, 99) } : i))
        : [...c, { id, qty }],
    )
    setCartOpen(true)
  }
  const setQty = (id, qty) =>
    setCart((c) => (qty < 1 ? c.filter((i) => i.id !== id) : c.map((i) => (i.id === id ? { ...i, qty: Math.min(qty, 99) } : i))))
  const toggleWish = (id) => setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]))

  // After a UPI order is submitted, take just those quantities out of the cart.
  const removeOrdered = (ordered = []) =>
    setCart((c) => c.map((i) => ({ ...i, qty: i.qty - (ordered.find((o) => o.slug === i.id)?.qty || 0) })).filter((i) => i.qty > 0))

  const lines = cart
    .map((i) => ({ ...i, product: findProduct(i.id) }))
    .filter((l) => l.product && l.product.inStock !== false)
  const wishlist = savedWishes.filter(findProduct)
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const subtotal = lines.reduce((n, l) => n + (priceOf(l.product) ?? 0) * l.qty, 0)
  const unpriced = lines.some((l) => priceOf(l.product) == null)

  return (
    <StoreContext.Provider
      value={{ lines, count, subtotal, unpriced, addToCart, setQty, removeOrdered, wishlist, toggleWish, cartOpen, setCartOpen, toast, notify }}
    >
      {children}
    </StoreContext.Provider>
  )
}

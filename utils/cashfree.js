// Loads Cashfree's official checkout script only when someone is about to pay.
let loading
export function loadCashfree(mode) {
  loading ||= new Promise((resolve, reject) => {
    if (window.Cashfree) return resolve()
    const script = document.createElement('script')
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js'
    script.onload = resolve
    script.onerror = () => { loading = null; script.remove(); reject(new Error('Could not load the payment page. Check your internet and try again.')) }
    document.head.appendChild(script)
  })
  return loading.then(() => window.Cashfree({ mode }))
}

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }
const write = (key, value) => { try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode */ } }

// The last Cashfree order: its private token and what was in the cart.
export const lastOrder = () => read('pipebloom-cf-order')
export const saveLastOrder = (value) => write('pipebloom-cf-order', value)
export const lastAttempt = () => read('pipebloom-cf-attempt')
export const saveAttempt = (value) => write('pipebloom-cf-attempt', value)

// Cashfree sends the buyer back to ...?t=<token>. Keep the token, tidy the address, open the order page.
export function takeReturnToken() {
  const token = new URLSearchParams(window.location.search).get('t')
  if (!token) return
  const saved = lastOrder()
  saveLastOrder(saved?.token === token ? saved : { token })
  window.history.replaceState(null, '', `${window.location.pathname}#/order`)
}

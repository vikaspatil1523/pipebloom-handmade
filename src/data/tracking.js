// Customer order tracking. The database answers only when order number and mobile both match.
import { rpc } from './payments.js'

export const trackOrder = (orderNo, phone) => rpc('track_order', { p_order_no: orderNo, p_phone: phone })
export const trackPath = (orderNo) => `/track?order=${encodeURIComponent(orderNo)}`
export const trackUrl = (orderNo) => `${window.location.origin}${import.meta.env.BASE_URL}#${trackPath(orderNo)}`

// The buyer's own browser remembers the last order, so "Track your order" opens it directly.
const KEY = 'pipebloom-track'
export const rememberTrack = (orderNo, phone) => { try { localStorage.setItem(KEY, JSON.stringify({ orderNo, phone })) } catch { /* private mode */ } }
export const rememberedTrack = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }

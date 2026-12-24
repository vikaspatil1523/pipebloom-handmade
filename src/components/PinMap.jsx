import { useEffect, useRef, useState } from 'react'

const BASE = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/'
let loading
// Leaflet (free map library) is loaded only when a map is actually needed.
function loadLeaflet() {
  loading ||= new Promise((resolve, reject) => {
    if (window.L) return resolve()
    const css = document.createElement('link')
    css.rel = 'stylesheet'
    css.href = `${BASE}leaflet.css`
    const script = document.createElement('script')
    script.src = `${BASE}leaflet.js`
    script.onload = resolve
    script.onerror = () => { loading = null; script.remove(); reject(new Error('Could not load the map. Check your internet and try again.')) }
    document.head.append(css, script)
  })
  return loading.then(() => window.L)
}

// Tap the map or drag the pin to the exact spot.
export default function PinMap({ pin, onPin }) {
  const box = useRef(null)
  const map = useRef(null)
  const marker = useRef(null)
  const change = useRef(onPin)
  change.current = onPin
  const [problem, setProblem] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let live = true
    loadLeaflet().then((L) => {
      if (!live || !box.current) return
      map.current = L.map(box.current, { scrollWheelZoom: false }).setView([19.24, 73.13], 11)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors | Routing by openrouteservice' }).addTo(map.current)
      map.current.on('click', (e) => change.current({ lat: e.latlng.lat, lng: e.latlng.lng }))
      setReady(true)
    }).catch((x) => live && setProblem(x.message))
    return () => { live = false; map.current?.remove(); map.current = null; marker.current = null }
  }, [])

  useEffect(() => {
    if (!ready || !map.current) return
    const L = window.L
    map.current.invalidateSize()
    if (!pin) { marker.current?.remove(); marker.current = null; return }
    if (!marker.current) {
      const icon = L.divIcon({ className: 'pin-icon', iconSize: [28, 28], iconAnchor: [14, 28] })
      marker.current = L.marker(pin, { draggable: true, icon, keyboard: true, title: 'Delivery location' }).addTo(map.current)
      marker.current.on('dragend', () => { const p = marker.current.getLatLng(); change.current({ lat: p.lat, lng: p.lng }) })
    } else marker.current.setLatLng(pin)
    map.current.setView(pin, Math.max(map.current.getZoom(), 15), { animate: false })
  }, [ready, pin?.lat, pin?.lng])

  return problem ? <p className="warning" role="alert">{problem}</p> : <div className="pin-map" ref={box} />
}

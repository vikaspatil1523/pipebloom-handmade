import { useEffect, useState } from 'react'
import { LocateFixed, MapPin } from 'lucide-react'
import PinMap from './PinMap.jsx'
import { mapServer } from '../data/delivery.js'
import { money } from '../utils/format.js'

// Customer confirms where to deliver; the server then measures the road distance.
export default function DeliveryLocation({ delivery, address, pincode }) {
  const [pin, setPin] = useState(delivery.pin)
  const [places, setPlaces] = useState([])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const complete = address.trim().length >= 10 && /^[1-9]\d{5}$/.test(pincode.trim())

  // A changed address needs a new location.
  useEffect(() => { setPin(delivery.pin); setPlaces([]); setError('') }, [address, pincode])

  const run = async (name, work) => {
    setBusy(name); setError('')
    try { await work() } catch (x) { setError(x.message) }
    setBusy('')
  }
  const find = () => run('find', async () => {
    let { places: found } = await mapServer('search', { text: `${address.trim()}, ${pincode.trim()}` })
    if (!found.length) ({ places: found } = await mapServer('search', { text: `${pincode.trim()}, India` }))
    setOpen(true); setPlaces(found)
    if (found.length) setPin({ lat: found[0].lat, lng: found[0].lng })
    else setError('We could not find that address. Check it, or tap your location on the map.')
  })
  const locate = () => {
    setOpen(true); setError('')
    if (!navigator.geolocation) return setError('Your browser cannot share your location. Tap it on the map.')
    navigator.geolocation.getCurrentPosition(
      (p) => setPin({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setError('Location was not shared. Search your address or tap the map.'), { enableHighAccuracy: true, timeout: 10000 })
  }
  const done = delivery.price
  return (
    <div className="delivery-box">
      <h3><MapPin size={17} /> Delivery location</h3>
      {!complete ? <p className="muted">Enter your address and 6-digit PIN code first.</p> : (
        <>
          <div className="delivery-actions">
            <button type="button" className="btn small outline" disabled={!!busy} onClick={find}>{busy === 'find' ? 'Searching…' : 'Find on map'}</button>
            <button type="button" className="btn small outline" onClick={locate}><LocateFixed size={14} /> Use my location</button>
          </div>
          {(open || pin) && (
            <>
              {places.length > 1 && (
                <label>Is it one of these?
                  <select onChange={(e) => setPin({ lat: places[e.target.value].lat, lng: places[e.target.value].lng })}>
                    {places.map((p, i) => <option key={`${p.label}${i}`} value={i}>{p.label}</option>)}
                  </select>
                </label>
              )}
              <p className="muted">Move the pin (or tap the map) to your exact door.</p>
              <PinMap pin={pin} onPin={setPin} />
              <button type="button" className="btn block" disabled={!pin || !!busy} onClick={() => run('confirm', () => delivery.confirm(pin))}>
                {busy === 'confirm' ? 'Calculating…' : 'Confirm this location'}
              </button>
              {delivery.pin && pin && (pin.lat !== delivery.pin.lat || pin.lng !== delivery.pin.lng) && <p className="warning">Press “Confirm this location” to use the new pin.</p>}
            </>
          )}
        </>
      )}
      {(error || delivery.error) && <p className="warning" role="alert">{error || delivery.error}</p>}
      {done?.message && <p className="warning" role="alert">{done.message}</p>}
      {done?.charge != null && (
        <p className="delivery-result" role="status">
          {done.method === 'override' ? 'Delivery charge approved for you' : `Distance ${done.km} km`}: <b>{done.charge ? money(Number(done.charge)) : 'Free delivery'}</b>
        </p>
      )}
    </div>
  )
}

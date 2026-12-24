import { useEffect, useState } from 'react'
import { Copy, MessageCircle, Smartphone, X } from 'lucide-react'
import QRCode from 'qrcode'
import Panel from './Panel.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { storeConfig } from '../data/storeConfig.js'
import { money, priceOf } from '../utils/format.js'
import { upiLink } from '../utils/upi.js'
import { upiPaidMessage, whatsappLink } from '../utils/whatsapp.js'

// Quick UPI payment from the product itself. Nothing is marked paid: the shop checks its bank.
export default function UpiPopup({ product, qty, options, settings, onClose }) {
  const { notify } = useStore()
  const [qr, setQr] = useState('')
  const price = priceOf(product)
  const subtotal = (price || 0) * qty
  const free = storeConfig.freeShippingAbove && subtotal >= storeConfig.freeShippingAbove
  const delivery = free ? 0 : Number(settings?.delivery_charge || 0)
  const total = subtotal + delivery
  const ready = Boolean(settings?.upi_enabled && settings.upi_id && price != null)
  const link = ready ? upiLink({ upiId: settings.upi_id, name: settings.upi_name, amount: total, note: product.name }) : ''
  useEffect(() => {
    if (link) QRCode.toDataURL(link, { width: 480, margin: 2 }).then(setQr)
  }, [link])
  const copy = async () => {
    try { await navigator.clipboard.writeText(settings.upi_id); notify('UPI ID copied.') }
    catch { notify('Press and hold the UPI ID to copy it.') }
  }
  return (
    <Panel open onClose={onClose} label="Pay online via UPI">
      <div className="panel-head">
        <h2>Pay via UPI</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
      </div>
      <div className="upi-pop">
        <p><b>{product.name}</b> × {qty}{options['Selected colour'] && ` · ${options['Selected colour']}`}</p>
        {!settings ? <p className="loading">Loading…</p> : price == null ? (
          <p>The price of this bouquet is not listed yet. Please ask us on WhatsApp.</p>
        ) : !ready ? (
          <p>UPI payment is not set up yet. Please order on WhatsApp.</p>
        ) : (
          <>
            <p className="upi-total">{money(total)} <small>{delivery ? `includes ${money(delivery)} delivery` : 'free delivery'}</small></p>
            <a className="btn large block" href={link}><Smartphone size={18} /> Open UPI app</a>
            {qr && <figure className="pay-qr"><img src={qr} alt={`QR code to pay ${money(total)}`} /><figcaption>Or scan this QR code. The amount is filled in.</figcaption></figure>}
            <div className="pay-id">
              <span><small>UPI ID · {settings.upi_name}</small><b>{settings.upi_id}</b></span>
              <button type="button" className="btn small outline" onClick={copy}><Copy size={14} /> Copy</button>
            </div>
            <a className="btn large block wa" href={whatsappLink(upiPaidMessage(product, qty, options, total))} target="_blank" rel="noreferrer">
              <MessageCircle size={18} /> I have paid, send on WhatsApp
            </a>
            <p className="muted">In WhatsApp, attach your payment screenshot, type your delivery address and press send. Your order is confirmed after we check the payment.</p>
          </>
        )}
      </div>
    </Panel>
  )
}

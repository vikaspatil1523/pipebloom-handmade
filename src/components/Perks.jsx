import { Gift, Heart, MessageCircle, Truck } from 'lucide-react'
import { storeConfig } from '../data/storeConfig.js'
import { money } from '../utils/format.js'

export default function Perks() {
  const goal = storeConfig.freeShippingAbove
  const perks = [
    goal ? [Truck, 'Free Shipping', `On orders above ${money(goal)}`] : [Truck, 'Careful Delivery', 'Packed with care'],
    [Heart, 'Handmade with Love', 'In every detail'],
    [Gift, 'Gift Ready', 'Made to delight'],
    [MessageCircle, 'Personal Support', 'Chat with us directly'],
  ]
  return (
    <ul className="perks">
      {perks.map(([Icon, title, text]) => (
        <li key={title}><Icon size={32} strokeWidth={1.4} /><span><b>{title}</b><small>{text}</small></span></li>
      ))}
    </ul>
  )
}

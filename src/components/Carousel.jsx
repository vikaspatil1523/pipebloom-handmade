import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import ProductCard from './ProductCard.jsx'

export default function Carousel({ products, label }) {
  const track = useRef(null)
  const move = (dir) => track.current.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: 'smooth' })
  return (
    <div className="carousel" role="region" aria-label={label}>
      {products.length > 4 && <button className="arrow prev" onClick={() => move(-1)} aria-label="Previous products"><ChevronLeft size={20} /></button>}
      <div className="track" ref={track}>
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {products.length > 4 && <button className="arrow next" onClick={() => move(1)} aria-label="Next products"><ChevronRight size={20} /></button>}
    </div>
  )
}

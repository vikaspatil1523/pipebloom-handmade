import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import SmartImage from './SmartImage.jsx'
import { storeConfig } from '../data/storeConfig.js'
import { href } from '../utils/router.js'

export default function Hero() {
  const slides = storeConfig.hero
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (slides.length < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setI((x) => (x + 1) % slides.length), 6500)
    return () => clearTimeout(t)
  }, [i, paused, slides.length])
  const s = slides[i]
  return (
    <section className="hero" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="hero-copy" key={`copy-${i}`}>
        <h1>{s.heading} <em>{s.highlight}</em></h1>
        <p>{s.description}</p>
        <a className="btn large" href={href(s.buttonLink)}>{s.buttonText} <ArrowRight size={17} /></a>
      </div>
      <div className="hero-media" key={`img-${i}`}>
        <SmartImage src={s.image} alt={`${storeConfig.brandName} handmade flowers`} eager />
      </div>
      {slides.length > 1 && (
        <div className="dots">
          {slides.map((_, n) => <button key={n} className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Show slide ${n + 1}`} />)}
        </div>
      )}
    </section>
  )
}

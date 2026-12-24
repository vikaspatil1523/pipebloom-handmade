import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import SmartImage from './SmartImage.jsx'
import { storeConfig, fullName } from '../data/storeConfig.js'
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
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width:700px)').matches)
  useEffect(() => {
    const m = window.matchMedia('(max-width:700px)')
    const change = () => setPhone(m.matches)
    m.addEventListener('change', change)
    return () => m.removeEventListener('change', change)
  }, [])
  // A banner made for phones fills the whole width; without one, phones show the desktop photo on the right.
  const own = phone && Boolean(s.mobileImage)
  const image = own ? s.mobileImage : s.image
  return (
    <section className={`hero ${own ? 'own-mobile' : ''}`} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="hero-copy" key={`copy-${i}`}>
        <h1>{s.heading} <em>{s.highlight}</em></h1>
        <p>{s.description}</p>
        <a className="btn large" href={href(s.buttonLink)}>{s.buttonText} <ArrowRight size={17} /></a>
      </div>
      <div className="hero-media" key={`img-${i}`}>
        <SmartImage key={image} src={image} alt={`${fullName} handmade flowers`} eager />
      </div>
      {slides.length > 1 && (
        <div className="dots">
          {slides.map((_, n) => <button key={n} className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Show slide ${n + 1}`} />)}
        </div>
      )}
    </section>
  )
}

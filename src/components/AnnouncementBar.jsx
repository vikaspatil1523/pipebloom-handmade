import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { storeConfig } from '../data/storeConfig.js'

export default function AnnouncementBar() {
  const list = storeConfig.announcements
  const [i, setI] = useState(0)
  useEffect(() => {
    if (list.length < 2) return
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 5000)
    return () => clearInterval(t)
  }, [list.length])
  if (!list.length) return null
  const step = (d) => setI((x) => (x + d + list.length) % list.length)
  return (
    <div className="announce">
      {list.length > 1 && <button onClick={() => step(-1)} aria-label="Previous announcement"><ChevronLeft size={15} /></button>}
      <p key={i}>{list[i % list.length]}</p>
      {list.length > 1 && <button onClick={() => step(1)} aria-label="Next announcement"><ChevronRight size={15} /></button>}
    </div>
  )
}

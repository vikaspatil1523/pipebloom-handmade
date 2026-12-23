import { useEffect, useRef, useState } from 'react'

export default function Reveal({ children, className = '', as: Tag = 'section', ...props }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(!('IntersectionObserver' in window))
  useEffect(() => {
    if (shown) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown(true), { rootMargin: '0px 0px -40px 0px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [shown])
  return (
    <Tag ref={ref} className={`reveal ${shown ? 'in' : ''} ${className}`} {...props}>
      {children}
    </Tag>
  )
}

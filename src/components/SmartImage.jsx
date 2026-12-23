import { useState } from 'react'
import { asset } from '../utils/format.js'

// Shows a shimmer while loading and a tidy fallback if a file is missing.
export default function SmartImage({ src, alt = '', className = '', eager = false, position }) {
  const [state, setState] = useState('loading')
  return (
    <span className={`smart-img ${state} ${className}`}>
      {state === 'error' ? (
        <span className="img-fallback">Photo coming soon</span>
      ) : (
        <img
          src={asset(src)}
          alt={alt}
          style={position ? { objectPosition: position } : undefined}
          loading={eager ? 'eager' : 'lazy'}
          onLoad={() => setState('ready')}
          onError={() => setState('error')}
        />
      )}
    </span>
  )
}

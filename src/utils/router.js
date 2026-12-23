// Tiny hash router: links look like /#/shop, so refreshing any page works on GitHub Pages.
import { useEffect, useState } from 'react'

const read = () => {
  const [path, query = ''] = window.location.hash.replace(/^#/, '').split('?')
  return { path: path || '/', query: new URLSearchParams(query) }
}

export const href = (to) => `#${to}`
export const navigate = (to) => { window.location.hash = to }

export function useRoute() {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onChange = () => {
      setRoute(read())
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

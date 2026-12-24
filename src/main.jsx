import { takeReturnToken } from './utils/cashfree.js'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { StoreProvider } from './context/StoreContext.jsx'
import { storeConfig } from './data/storeConfig.js'
import { loadCatalog } from './data/catalog.js'
import './styles.css'
import './pages.css'

// Brand colours from storeConfig become CSS variables.
for (const [key, value] of Object.entries(storeConfig.colors)) {
  const name = key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
  document.documentElement.style.setProperty(`--${name}`, value)
}

loadCatalog()
// Pick up admin changes when a visitor returns to an open tab.
let loadedAt = Date.now()
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && Date.now() - loadedAt > 60000) { loadedAt = Date.now(); loadCatalog() }
})

takeReturnToken()
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </React.StrictMode>,
)

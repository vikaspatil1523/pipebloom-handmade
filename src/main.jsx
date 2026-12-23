import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { StoreProvider } from './context/StoreContext.jsx'
import { storeConfig } from './data/storeConfig.js'
import './styles.css'
import './pages.css'

// Brand colours from storeConfig become CSS variables.
for (const [key, value] of Object.entries(storeConfig.colors)) {
  const name = key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
  document.documentElement.style.setProperty(`--${name}`, value)
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </React.StrictMode>,
)

import SectionHeading from '../components/SectionHeading.jsx'
import NotFound from './NotFound.jsx'
import { usePaymentSettings } from '../data/payments.js'
import { POLICIES } from '../data/policies.js'

export default function Policy({ id }) {
  const settings = usePaymentSettings()
  const title = POLICIES[id]
  if (!title) return <NotFound />
  if (!settings) return <p className="loading">Loading…</p>
  if (!settings.pages?.[id]) return <NotFound />
  return (
    <div className="section page policy">
      <SectionHeading as="h1" title={title} />
      <p>{settings.pages[id]}</p>
    </div>
  )
}

import { href } from '../utils/router.js'

export default function NotFound() {
  return (
    <div className="section page empty">
      <h1>This bloom has wandered off</h1>
      <p>We couldn’t find that page.</p>
      <a className="btn" href={href('/shop')}>Back to the shop</a>
    </div>
  )
}

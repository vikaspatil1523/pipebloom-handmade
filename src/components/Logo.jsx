import { storeConfig } from '../data/storeConfig.js'
import { asset } from '../utils/format.js'
import { href } from '../utils/router.js'

export default function Logo() {
  return (
    <a className="logo" href={href('/')} aria-label={`${storeConfig.brandName} home`}>
      <img src={asset(storeConfig.logo)} alt="" />
      <span>
        <b>{storeConfig.brandName}</b>
        <small>{storeConfig.brandSubline}</small>
      </span>
    </a>
  )
}

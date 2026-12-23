import SmartImage from '../components/SmartImage.jsx'
import Perks from '../components/Perks.jsx'
import { storeConfig, fullName } from '../data/storeConfig.js'
import { href } from '../utils/router.js'

export default function About() {
  const { story } = storeConfig
  return (
    <div className="page">
      <div className="story">
        <SmartImage src={story.image} alt="Making handmade flowers" eager />
        <div>
          <p className="kicker">About {fullName}</p>
          <h1>{story.title}</h1>
          {story.paragraphs.map((t) => <p key={t}>{t}</p>)}
          <a className="btn" href={href('/shop')}>Shop the collection</a>
        </div>
      </div>
      <Perks />
    </div>
  )
}

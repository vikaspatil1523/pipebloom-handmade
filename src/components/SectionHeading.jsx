export default function SectionHeading({ title, subtitle, as: H = 'h2' }) {
  return (
    <div className="heading">
      <H>{title}</H>
      {subtitle && <p>{subtitle}</p>}
    </div>
  )
}

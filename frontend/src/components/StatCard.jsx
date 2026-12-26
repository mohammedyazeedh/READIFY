function StatCard({ label, value, subtext = '', icon, accentTone = 'apple-ink' }) {
  return (
    <article className={`stat-card stat-card--${accentTone}`}>
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        <span className="stat-card__icon-wrap" aria-hidden="true">
          {icon}
        </span>
      </div>
      <div className="stat-card__value">{value}</div>
      {subtext && <p className="stat-card__subtext">{subtext}</p>}
    </article>
  )
}

export default StatCard

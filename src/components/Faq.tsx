/** FAQ en accordéon natif (details/summary) : lisible sans JavaScript et par les moteurs. */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="faq">
      {items.map((it, i) => (
        <details key={i} open={i === 0}>
          <summary>{it.q}</summary>
          <p>{it.a}</p>
        </details>
      ))}
    </div>
  )
}

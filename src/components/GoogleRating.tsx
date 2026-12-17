/** Note Google relevée sur Google Maps (mention « avis Google » obligatoire, date de relevé en infobulle). */
export function GoogleRating({ rating, reviews, checkedAt }: { rating: number; reviews: number; checkedAt?: string | null }) {
  const date = checkedAt ? new Date(checkedAt).toLocaleDateString('fr-FR') : null
  const r = rating.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return (
    <span className="g-rating" title={date ? `Note Google relevée le ${date}` : 'Note Google'}>
      <svg viewBox="0 0 20 20" aria-hidden="true" width="15" height="15">
        <path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.8l-5.2 2.8 1-5.8L1.5 7.7l5.9-.8z" fill="currentColor" />
      </svg>
      <b>{r}</b>
      <span>
        ({reviews.toLocaleString('fr-FR')} avis Google)
      </span>
    </span>
  )
}

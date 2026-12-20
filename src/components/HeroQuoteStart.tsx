/**
 * Recherche du haut de page d'accueil : besoin + code postal → prestataires proches (/recherche).
 * Formulaire GET classique (fonctionne sans JavaScript). Repris en tête de la page de résultats pour affiner.
 */
export function HeroQuoteStart({
  options,
  besoin,
  cp,
  compact = false,
}: {
  options: { value: string; label: string }[]
  besoin?: string
  cp?: string
  compact?: boolean
}) {
  const list = options.length
    ? options
    : [
        { value: 'infogerance', label: 'Infogérance' },
        { value: 'maintenance-informatique', label: 'Maintenance informatique' },
        { value: 'cybersecurite', label: 'Cybersécurité' },
      ]
  return (
    <form className={`qi-start${compact ? ' is-compact' : ''}`} action="/recherche" method="get">
      <label className="qi-start-field">
        <span>Votre besoin</span>
        <select name="besoin" defaultValue={besoin || list[0].value}>
          {list.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
          <option value="autre">Autre besoin informatique</option>
        </select>
      </label>
      <label className="qi-start-field is-cp">
        <span>Code postal</span>
        <input
          name="cp"
          inputMode="numeric"
          pattern="\d{5}"
          maxLength={5}
          placeholder="Ex : 31000"
          autoComplete="postal-code"
          defaultValue={cp}
          required
          title="Code postal à 5 chiffres"
        />
      </label>
      <button className="qi-start-btn" type="submit">
        {compact ? 'Rechercher' : 'Voir les prestataires'} <span aria-hidden="true">→</span>
      </button>
    </form>
  )
}

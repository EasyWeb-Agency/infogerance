/**
 * Début du formulaire de devis dans le haut de page d'accueil : besoin + code postal.
 * Formulaire GET classique (fonctionne sans JavaScript) : le tunnel /devis reprend les deux réponses.
 */
export function HeroQuoteStart({ options }: { options: { value: string; label: string }[] }) {
  const list = options.length
    ? options
    : [
        { value: 'infogerance', label: 'Infogérance' },
        { value: 'maintenance-informatique', label: 'Maintenance informatique' },
        { value: 'cybersecurite', label: 'Cybersécurité' },
      ]
  return (
    <form className="qi-start" action="/devis" method="get">
      <label className="qi-start-field">
        <span>Votre besoin</span>
        <select name="besoin" defaultValue={list[0].value}>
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
        <input name="cp" inputMode="numeric" pattern="\d{5}" maxLength={5} placeholder="Ex : 31000" autoComplete="postal-code" />
      </label>
      <button className="qi-start-btn" type="submit">
        Demander 3 devis <span aria-hidden="true">→</span>
      </button>
    </form>
  )
}

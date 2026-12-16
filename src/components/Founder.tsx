/** Présence humaine sur le site : les conseillers Quel Infogérant (pas de photo tant qu'il n'y a pas de portrait validé). */

export const FOUNDER = {
  name: 'Un conseiller Quel Infogérant',
  first: 'Un conseiller',
  role: 'Conseiller Quel Infogérant',
}

/** Vignette ronde : monogramme de la marque. */
export function FounderAvatar({ size = 48 }: { size?: number }) {
  return (
    <span className="f-avatar f-mono" aria-hidden="true" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}>
      <span>Q<i>.</i></span>
    </span>
  )
}

/** Signature : avatar + nom + fonction (ou texte libre). */
export function FounderSign({ text, size = 44, dark = false }: { text?: string; size?: number; dark?: boolean }) {
  return (
    <div className={`f-sign${dark ? ' is-dark' : ''}`}>
      <FounderAvatar size={size} />
      <div>
        <strong>{FOUNDER.name}</strong>
        <span>{text ?? FOUNDER.role}</span>
      </div>
    </div>
  )
}

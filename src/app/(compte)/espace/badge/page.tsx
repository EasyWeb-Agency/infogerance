import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { CopyButton } from '@/components/CopyButton'
import { getCompany, requireUser } from '@/lib/session'
import { SITE_URL } from '@/lib/site-url'

export const metadata: Metadata = { title: 'Badge Quel Infogérant' }

/**
 * Badge « Référencé sur Quel Infogérant » à poser sur le site de l'entreprise : il renvoie vers sa fiche publique.
 * Le lien est un lien normal (sans nofollow) : c'est lui qui renforce à la fois la fiche et le site Quel Infogérant.
 */
export default async function BadgePage() {
  const user = await requireUser('/espace/badge')
  const company = await getCompany(user)
  if (!company) redirect('/espace')
  const published = company.doc.status === 'published'
  const path = `/prestataire/${company.doc.slug}`
  const href = `${SITE_URL}${path}`
  const title = `Fiche ${company.doc.name} sur Quel Infogérant`
  const snippet = (variant: '' | '-sombre') =>
    `<a href="${href}" title="${title}"><img src="${SITE_URL}/badge/reference-qi${variant}.svg" alt="Référencé sur Quel Infogérant, comparateur de prestataires informationnels" width="168" height="56"></a>`

  return (
    <div className="esp-page">
      <header className="esp-head">
        <h1>Badge Quel Infogérant</h1>
        <p>
          Montrez à vos visiteurs que votre entreprise est référencée sur Quel Infogérant. Le badge renvoie vers votre fiche : vos prospects y
          retrouvent vos réalisations et vos avis, et votre fiche gagne en visibilité dans les moteurs de recherche.
        </p>
      </header>

      {!published && (
        <section className="esp-card">
          <p className="muted-s">Votre fiche n’est pas encore publiée. Vous pourrez poser le badge dès sa publication par l’équipe Quel Infogérant.</p>
        </section>
      )}

      {(['', '-sombre'] as const).map((v) => (
        <section key={v || 'clair'} className="esp-card">
          <h2 className="esp-h">{v ? 'Version sombre' : 'Version claire'}</h2>
          <div className={`bdg-preview${v ? ' is-dark' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/badge/reference-qi${v}.svg`} alt="Référencé sur Quel Infogérant" width={168} height={56} />
          </div>
          <p className="muted-s">Copiez ce code dans le pied de page ou la page « À propos » de votre site :</p>
          <p className="mk-link">
            <code>{snippet(v)}</code>
          </p>
          <CopyButton text={snippet(v)} />
        </section>
      ))}

      <section className="esp-card">
        <h2 className="esp-h">Où le placer ?</h2>
        <ul className="muted-s">
          <li>dans le pied de page de votre site, à côté de vos certifications ;</li>
          <li>sur votre page « À propos » ou « Nos références » ;</li>
          <li>dans la signature de vos e-mails commerciaux (lien vers votre fiche).</li>
        </ul>
      </section>
    </div>
  )
}

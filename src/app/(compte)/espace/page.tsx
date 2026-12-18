import type { Metadata } from 'next'
import Link from 'next/link'
import { BuyerDashboard } from '@/components/BuyerDashboard'
import { Icon } from '@/components/Icons'
import { Ring } from '@/components/Ring'
import { getClient, rel } from '@/lib/catalog'
import { companyChecks, completeness, PREVIEW_HREF, publicHref } from '@/lib/company'
import { firstName, getProviderLeads } from '@/lib/espace'
import { getCompany, requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Tableau de bord' }

type Props = { searchParams: Promise<{ bienvenue?: string }> }

export default async function Dashboard({ searchParams }: Props) {
  const { bienvenue } = await searchParams
  const user = await requireUser()
  if (user.role === 'buyer') return <BuyerDashboard user={user} welcome={!!bienvenue} />
  const company = await getCompany(user)
  const hello = firstName(user.name)
  const claimName = user.claim ? (rel<{ name: string }>(user.claim.value)?.name ?? null) : null

  const reviewCount = company
    ? (
        await (await getClient())
          .count({
            collection: 'reviews',
            where: { and: [{ provider: { equals: company.doc.id } }, { status: { equals: 'published' } }] },
            overrideAccess: true,
          })
          .catch(() => ({ totalDocs: 0 }))
      ).totalDocs
    : 0
  const checks = company ? companyChecks(company, { reviews: reviewCount }) : []
  const score = company ? completeness(checks) : 0
  const todo = checks.filter((c) => !c.done)
  const href = company ? publicHref(company) : null

  const leads = company?.kind === 'provider' ? await getProviderLeads(user, company.doc.plan ?? 'free') : []
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime()
  const leadStats = {
    total: leads.length,
    fresh: leads.filter((l) => l.state === 'sent' || l.state === 'preview').length,
    month: leads.filter((l) => l.sentAt && new Date(l.sentAt).getTime() >= monthStart).length,
  }


  return (
    <div className="esp-page">
      <header className="esp-head">
        <h1>{hello ? `Bonjour, ${hello}` : 'Bonjour'}</h1>
        <p>Votre fiche, vos demandes et ce qui reste à compléter.</p>
      </header>

      {bienvenue && (
        <div className="esp-banner esp-banner-ok" role="status">
          <Icon name="check" />
          <div>
            <b>Votre compte est créé.</b>
            <p>
              {company
                ? 'L’équipe Quel Infogérant vérifie l’entreprise avant de publier la fiche. Complétez-la dès maintenant : c’est elle que verront les acheteurs.'
                : 'L’équipe Quel Infogérant vérifie que vous représentez bien cette entreprise, puis vous confie la gestion de la fiche.'}
            </p>
          </div>
        </div>
      )}

      {!company ? (
        <section className="esp-card esp-status">
          <span className="esp-status-ico">
            <Icon name="clock" />
          </span>
          <div>
            <h2>Revendication en cours de vérification</h2>
            <p>
              Vous avez demandé à gérer la fiche {claimName ? <b>{claimName}</b> : 'de votre entreprise'}. Un membre de l’équipe Quel Infogérant
              vérifie votre lien avec l’entreprise (e-mail, fonction, SIREN) avant de vous en donner l’accès. Vous serez prévenu par e-mail.
            </p>
          </div>
        </section>
      ) : (
        <>
          <section className={`esp-card esp-status${company.doc.status === 'published' ? ' is-live' : ''}`}>
            <span className="esp-status-ico">
              <Icon name={company.doc.status === 'published' ? 'check' : 'clock'} />
            </span>
            <div>
              <h2>{company.doc.status === 'published' ? 'Fiche publiée' : 'Fiche en cours de vérification'}</h2>
              <p>
                {company.doc.status === 'published'
                  ? 'Votre fiche est visible des acheteurs. Gardez-la à jour : services, certifications, zone et réalisations servent à vous proposer les bons projets.'
                  : 'L’équipe Quel Infogérant contrôle l’entreprise (SIREN, interlocuteur) avant la publication. Vous pouvez compléter la fiche en attendant.'}
              </p>
            </div>
            {(href || company.kind === 'provider') && (
              <Link className="btn btn-primary btn-sm" href={company.kind === 'provider' ? PREVIEW_HREF : href!} target="_blank" rel="noopener">
                <Icon name="eye" /> Voir ma fiche publique
              </Link>
            )}
          </section>

          <div className="esp-grid">
            <section className="esp-card esp-score">
              <h2>Complétude de la fiche</h2>
              <div className="esp-score-top">
                <Ring value={score} />
                <div>
                  <p className="esp-score-num">{score} %</p>
                  <p className="muted-s">{todo.length ? `${todo.length} élément${todo.length > 1 ? 's' : ''} à compléter` : 'Fiche complète, bravo.'}</p>
                </div>
              </div>
              <ul className="esp-checks">
                {checks.map((c) => (
                  <li key={c.key} className={c.done ? 'is-done' : undefined}>
                    <Icon name={c.done ? 'check' : 'plus'} />
                    {c.done ? <span>{c.label}</span> : <Link href={c.href}>{c.label}</Link>}
                  </li>
                ))}
              </ul>
            </section>

            {company.kind === 'provider' ? (
              <section className="esp-card">
                <div className="esp-card-head">
                  <h2>Demandes reçues</h2>
                  <Link className="link" href="/espace/demandes">
                    Tout voir <Icon name="arrow" />
                  </Link>
                </div>
                <dl className="esp-stats">
                  <div>
                    <dt>À traiter</dt>
                    <dd>{leadStats.fresh}</dd>
                  </div>
                  <div>
                    <dt>Ce mois-ci</dt>
                    <dd>{leadStats.month}</dd>
                  </div>
                  <div>
                    <dt>Au total</dt>
                    <dd>{leadStats.total}</dd>
                  </div>
                </dl>
                <p className="muted-s">
                  {leadStats.total
                    ? 'Chaque projet est relu par un conseiller Quel Infogérant, puis transmis à 3 prestataires au plus.'
                    : 'Aucune demande pour l’instant. Les projets sont attribués selon vos métiers, vos marques et votre zone d’intervention : une fiche précise reçoit des demandes plus justes.'}
                </p>
              </section>
            ) : null}
          </div>
        </>
      )}

      <h2 className="esp-h2">Gagner en visibilité</h2>
      <section className="esp-card esp-offer">
        <span className="esp-offer-ico">
          <Icon name="rocket" />
        </span>
        <div>
          <h3>
            Position sponsorisée <span className="esp-pill">Visibilité immédiate</span>
          </h3>
          <p>
            Un emplacement marqué « Sponsorisé » en tête des pages classement de vos catégories. Le classement éditorial, lui, ne change pas :
            il ne dépend jamais de l’offre souscrite.
          </p>
        </div>
        <Link className="btn btn-secondary btn-sm" href="/espace/offre#sponsorise">
          En savoir plus
        </Link>
      </section>
    </div>
  )
}

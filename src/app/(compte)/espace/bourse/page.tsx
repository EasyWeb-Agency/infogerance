import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/Icons'
import { BuyLeadButton } from '@/components/MarketForms'
import { creditBalance, isSubscribed, marketLeads, regionName } from '@/lib/billing'
import { rel, type Category } from '@/lib/catalog'
import { formatDate } from '@/lib/editorial'
import { WORKSTATIONS, SITUATION, BUDGET, NEEDS, TIMELINE } from '@/lib/quote'
import { getCompany, requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Demandes disponibles' }

const label = (list: readonly { value: string; label: string }[], v?: string | null) => list.find((x) => x.value === v)?.label

type Props = { searchParams: Promise<{ tout?: string; paiement?: string; demande?: string }> }

export default async function MarketPage({ searchParams }: Props) {
  const user = await requireUser('/espace/bourse')
  const company = await getCompany(user)
  if (company?.kind !== 'provider') redirect('/espace')
  const provider = company.doc
  const sp = await searchParams
  const onlyMine = sp.tout === '0'
  const target = Number(sp.demande) > 0 ? Number(sp.demande) : null
  const [list, balance] = await Promise.all([marketLeads(provider), creditBalance(provider.id)])
  const shown = onlyMine ? list.filter((m) => m.matchCategory || m.matchRegion || m.mine) : list
  const validated = provider.status === 'published'
  const subscribed = isSubscribed(provider)

  return (
    <div className="esp-page">
      <header className="esp-head">
        <h1>Demandes disponibles</h1>
        <p>
          Des projets relus par un conseiller Quel Infogérant, proposés à 3 prestataires au plus. Vous voyez le besoin sans les coordonnées ; après
          l’achat, la demande passe dans « Mes demandes » avec le contact de l’acheteur.
        </p>
      </header>

      <div className="mk-bar esp-card">
        <span className="mk-balance">
          <Icon name="coins" /> Solde : <b>{balance}</b> crédit{Math.abs(balance) > 1 ? 's' : ''}
        </span>
        <Link className="btn btn-secondary btn-sm" href="/espace/credits">
          Acheter des crédits
        </Link>
        <span className="mk-filter">
          {onlyMine ? (
            <Link href="/espace/bourse">Afficher toutes les demandes ({list.length})</Link>
          ) : (
            <Link href="/espace/bourse?tout=0">Seulement celles qui correspondent à ma fiche</Link>
          )}
        </span>
      </div>

      {sp.paiement === 'ok' && (
        <div className={`esp-banner${subscribed ? ' esp-banner-ok' : ''}`} role="status">
          <Icon name={subscribed ? 'check' : 'clock'} />
          <div>
            <b>{subscribed ? 'Paiement enregistré.' : 'Paiement enregistré, votre abonnement s’active.'}</b>
            <p>
              {subscribed
                ? 'Vous pouvez acheter la demande ci-dessous pour voir les coordonnées de l’acheteur.'
                : 'Cela prend quelques secondes. Rechargez la page pour acheter la demande.'}
            </p>
          </div>
        </div>
      )}

      {!subscribed && sp.paiement !== 'ok' && (
        <div className="esp-banner" role="status">
          <Icon name="info" />
          <div>
            <b>L’achat de demandes est réservé aux abonnés.</b>
            <p>
              L’offre gratuite référence votre entreprise. Pour acheter les projets qui vous intéressent, passez à l’offre Partenaire.{' '}
              <Link href="/espace/offre">Voir l’offre</Link>
            </p>
          </div>
        </div>
      )}

      {!validated && (
        <div className="esp-banner" role="status">
          <Icon name="info" />
          <div>
            <b>Fiche en cours de validation.</b>
            <p>Vous pourrez acheter des demandes dès que l’équipe Quel Infogérant aura validé votre fiche.</p>
          </div>
        </div>
      )}

      {!shown.length ? (
        <section className="esp-card esp-empty">
          <Icon name="inbox" />
          <h2>Aucune demande disponible pour l’instant</h2>
          <p>
            Les demandes s’affichent ici selon vos services et votre zone d’intervention de votre fiche. Une fiche précise vous
            montre les projets qui vous correspondent.
          </p>
          <Link className="btn btn-secondary btn-sm" href="/espace/fiche">
            Compléter ma fiche
          </Link>
        </section>
      ) : (
        <ul className="esp-leads">
          {shown.map((m) => {
            const p = m.lead.project ?? {}
            const cat = rel<Category>(p.category)
            const full = m.buyers >= m.maxBuyers
            const facts = [
              ['Besoin principal', cat?.name || p.otherCategory],
              ['Postes', label(WORKSTATIONS, p.workstations)],
              ['Situation', label(SITUATION, p.situation)],
              ['Prestations', (p.needs ?? []).map((n) => label(NEEDS, n)).filter(Boolean).join(', ')],
              ['Démarrage', label(TIMELINE, p.timeline)],
              ['Budget', label(BUDGET, p.budget)],
              ['Lieu', [m.dept && `Département ${m.dept}`, regionName(m.region)].filter(Boolean).join(', ')],
            ].filter(([, v]) => v) as [string, string][]
            return (
              <li key={m.lead.id} id={`demande-${m.lead.id}`} className={`esp-card esp-lead${target === m.lead.id ? ' is-target' : ''}`}>
                <div className="esp-lead-head">
                  <div>
                    <p className="esp-lead-ref">
                      {m.lead.reference} · publiée le {formatDate(m.lead.createdAt)}
                    </p>
                    <h2>{cat?.name || p.otherCategory || 'Besoin informatique'}</h2>
                  </div>
                  <span className="mk-places">
                    {m.buyers}/{m.maxBuyers} prestataire{m.maxBuyers > 1 ? 's' : ''}
                  </span>
                </div>
                {(m.matchCategory || m.matchRegion) && (
                  <p className="mk-match">
                    <Icon name="check" /> Correspond à votre fiche
                    {m.matchCategory && m.matchRegion ? ' (catégorie et zone)' : m.matchCategory ? ' (catégorie)' : ' (zone d’intervention)'}
                  </p>
                )}
                {p.description && <p className="esp-lead-desc">{p.description}</p>}
                <dl className="esp-facts">
                  {facts.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mk-foot">
                  {m.mine ? (
                    <Link className="link" href="/espace/demandes">
                      Déjà dans vos demandes <Icon name="arrow" />
                    </Link>
                  ) : m.price == null ? (
                    <span className="muted-s">Prix en cours de fixation par l’équipe Quel Infogérant.</span>
                  ) : full ? (
                    <span className="muted-s">Toutes les places sont prises.</span>
                  ) : !subscribed ? (
                    // Non abonné : on l'emmène vers l'abonnement, puis il revient ici acheter la demande.
                    <span className="mk-buy">
                      <Link className="btn btn-primary btn-sm" href={`/espace/offre?demande=${m.lead.id}#sponsorise`}>
                        M’abonner et contacter <Icon name="arrow" />
                      </Link>
                      <span className="muted-s">{m.price} crédit{m.price > 1 ? 's' : ''} · achat réservé aux abonnés</span>
                    </span>
                  ) : validated && balance < m.price ? (
                    <span className="mk-buy">
                      <Link className="btn btn-primary btn-sm" href={`/espace/credits?demande=${m.lead.id}`}>
                        Acheter des crédits et contacter <Icon name="arrow" />
                      </Link>
                      <span className="muted-s">
                        {m.price} crédit{m.price > 1 ? 's' : ''}, solde {balance}
                      </span>
                    </span>
                  ) : (
                    <BuyLeadButton
                      leadId={m.lead.id}
                      price={m.price}
                      disabled={!validated}
                      reason={!validated ? 'Fiche en attente de validation' : undefined}
                    />
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

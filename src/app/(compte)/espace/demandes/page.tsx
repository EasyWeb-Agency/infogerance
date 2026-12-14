import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/Icons'
import { BuyLeadButton } from '@/components/MarketForms'
import { creditBalance, getBilling, isSubscribed, leadPrice } from '@/lib/billing'
import type { Lead } from '@/payload-types'
import { rel, type Category } from '@/lib/catalog'
import { formatDate } from '@/lib/editorial'
import { getProviderLeads } from '@/lib/espace'
import { WORKSTATIONS, SITUATION, BUDGET, NEEDS, TIMELINE } from '@/lib/quote'
import { getCompany, requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Mes demandes' }

const label = (list: readonly { value: string; label: string }[], v?: string | null) => list.find((x) => x.value === v)?.label
const STATE: Record<string, string> = {
  preview: 'Nouvelle',
  sent: 'Nouvelle',
  viewed: 'Consultée',
  contacted: 'Contacté',
  quoted: 'Devis envoyé',
  declined: 'Refusée',
}

type Props = { searchParams: Promise<{ achat?: string }> }

const priceOf = (billing: Awaited<ReturnType<typeof getBilling>>) => (lead: Lead) => leadPrice(lead, billing)

export default async function LeadsPage({ searchParams }: Props) {
  const { achat } = await searchParams
  const user = await requireUser('/espace/demandes')
  const company = await getCompany(user)
  if (company?.kind !== 'provider') redirect('/espace')
  const plan = company.doc.plan ?? 'free'
  const [leads, billing, balance] = await Promise.all([getProviderLeads(user, plan), getBilling(), creditBalance(company.doc.id)])
  const subscribed = isSubscribed(company.doc)
  const price = priceOf(billing)

  return (
    <div className="esp-page">
      <header className="esp-head">
        <h1>Mes demandes</h1>
        <p>
          Les projets qu’un conseiller Quel Infogérant vous a attribués et ceux que vous avez achetés. Chaque projet est transmis à 3 prestataires au
          plus. D’autres projets vous attendent dans <Link href="/espace/bourse">Demandes disponibles</Link>.
          {' '}Les coordonnées de l’acheteur s’affichent après l’achat de la demande avec vos crédits, réservé aux abonnés.
        </p>
      </header>

      {achat === 'ok' && (
        <div className="esp-banner esp-banner-ok" role="status">
          <Icon name="check" />
          <div>
            <b>Demande achetée.</b>
            <p>Les coordonnées de l’acheteur sont visibles ci-dessous. Contactez-le rapidement : 2 autres prestataires au plus ont reçu le projet.</p>
          </div>
        </div>
      )}

      {!leads.length ? (
        <section className="esp-card esp-empty">
          <Icon name="inbox" />
          <h2>Aucune demande pour l’instant</h2>
          <p>
            Les projets sont attribués selon vos métiers, les marques que vous maîtrisez et votre zone d’intervention. Une fiche complète et
            précise vous fait recevoir des demandes plus justes.
          </p>
          <Link className="btn btn-secondary btn-sm" href="/espace/fiche">
            Compléter ma fiche
          </Link>
        </section>
      ) : (
        <ul className="esp-leads">
          {leads.map(({ lead, state, sentAt, unlocked, purchased }) => {
            const p = lead.project ?? {}
            const cat = rel<Category>(p.category)
            const facts = [
              ['Besoin principal', cat?.name || p.otherCategory || lead.category],
              ['Postes', label(WORKSTATIONS, p.workstations)],
              ['Situation', label(SITUATION, p.situation)],
              ['Prestations', (p.needs ?? []).map((n) => label(NEEDS, n)).filter(Boolean).join(', ')],
              ['Démarrage', label(TIMELINE, p.timeline)],
              ['Budget', label(BUDGET, p.budget)],
              ['Code postal', p.postcode],
            ].filter(([, v]) => v) as [string, string][]
            const c = lead.contact ?? {}
            return (
              <li key={lead.id} className="esp-card esp-lead">
                <div className="esp-lead-head">
                  <div>
                    <p className="esp-lead-ref">
                      {lead.reference} · {purchased ? 'achetée' : 'reçue'} le {formatDate(sentAt)}
                    </p>
                    <h2>{cat?.name || p.otherCategory || lead.category || 'Besoin informatique'}</h2>
                  </div>
                  <span className={`esp-state esp-state-${state}`}>{STATE[state] ?? state}</span>
                </div>
                {p.description && <p className="esp-lead-desc">{p.description}</p>}
                <dl className="esp-facts">
                  {facts.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className={`esp-contact${unlocked ? '' : ' is-locked'}`}>
                  {unlocked ? (
                    <>
                      <p>
                        <b>
                          {[c.firstName, c.lastName].filter(Boolean).join(' ')}
                          {c.jobTitle ? `, ${c.jobTitle}` : ''}
                        </b>
                        {c.company ? ` · ${c.company}` : ''}
                      </p>
                      <p className="esp-contact-links">
                        {c.email && (
                          <a href={`mailto:${c.email}`}>
                            <Icon name="mail" /> {c.email}
                          </a>
                        )}
                        {c.phone && (
                          <a href={`tel:${c.phone.replace(/\s/g, '')}`}>
                            <Icon name="phone" /> {c.phone}
                          </a>
                        )}
                      </p>
                    </>
                  ) : (
                    <div className="esp-lead-buy">
                      <p>
                        <Icon name="lock" /> Coordonnées de l’acheteur visibles après l’achat de la demande.
                      </p>
                      {!subscribed ? (
                        <Link className="btn btn-primary btn-sm" href="/espace/offre">
                          S’abonner pour acheter cette demande
                        </Link>
                      ) : price(lead) == null ? (
                        <span className="muted-s">Prix en cours de fixation par l’équipe Quel Infogérant.</span>
                      ) : (
                        <BuyLeadButton
                          leadId={lead.id}
                          price={price(lead)!}
                          disabled={balance < price(lead)!}
                          reason={balance < price(lead)! ? 'Crédits insuffisants' : undefined}
                        />
                      )}
                    </div>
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

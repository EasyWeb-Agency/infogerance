import Link from 'next/link'
import type { Lead, Provider, User } from '@/payload-types'
import { getClient, rel, type Category } from '@/lib/catalog'
import { formatDate } from '@/lib/editorial'
import { BUDGET, TIMELINE } from '@/lib/quote'
import { tradeLabel } from '@/lib/providers'
import { Icon } from './Icons'

const STATUS: Record<string, { label: string; tone: string }> = {
  new: { label: 'Relue par un conseiller', tone: 'wait' },
  to_call: { label: 'Un conseiller va vous rappeler', tone: 'wait' },
  qualified: { label: 'Recherche des prestataires', tone: 'wait' },
  sent: { label: 'Transmise aux prestataires', tone: 'ok' },
  won: { label: 'Projet conclu', tone: 'ok' },
  lost: { label: 'Clôturée', tone: 'off' },
}

/** Tableau de bord d'un acheteur : ses demandes de devis et les prestataires qui les ont reçues. */
export async function BuyerDashboard({ user, welcome }: { user: User; welcome: boolean }) {
  const payload = await getClient()
  const res = await payload.find({
    collection: 'leads',
    where: { and: [{ buyer: { equals: user.id } }, { status: { not_equals: 'spam' } }] },
    sort: '-createdAt',
    limit: 50,
    depth: 1,
    user,
    overrideAccess: false,
  })
  const leads = res.docs as Lead[]
  const hello = (user.name ?? '').trim().split(/\s+/)[0]

  return (
    <div className="esp-page">
      <header className="esp-head">
        <h1>{hello ? `Bonjour, ${hello}` : 'Bonjour'}</h1>
        <p>Vos demandes de devis, leur avancement et les prestataires qui les ont reçues.</p>
      </header>

      {welcome && (
        <div className="esp-banner esp-banner-ok" role="status">
          <Icon name="check" />
          <div>
            <b>Votre compte acheteur est créé.</b>
            <p>Vos demandes de devis s’affichent ici. Un conseiller Quel Infogérant les relit, puis les transmet à 3 prestataires au plus.</p>
          </div>
        </div>
      )}

      <div className="mk-bar esp-card">
        <span>Un nouveau projet ? Décrivez-le en quelques lignes, c’est gratuit.</span>
        <Link className="btn btn-primary btn-sm" href="/devis">
          Nouvelle demande de devis <Icon name="arrow" />
        </Link>
      </div>

      {!leads.length ? (
        <section className="esp-card esp-empty">
          <Icon name="inbox" />
          <h2>Aucune demande pour l’instant</h2>
          <p>
            Les demandes envoyées en étant connecté s’affichent ici. Une demande envoyée avant la création du compte avec la même adresse
            apparaît après une connexion par Google ou par code reçu par e-mail, qui confirment que l’adresse est bien la vôtre.
          </p>
          <Link className="btn btn-secondary btn-sm" href="/prestataires-informatiques">
            Comparer les prestataires
          </Link>
        </section>
      ) : (
        <ul className="esp-leads">
          {leads.map((lead) => {
            const p = lead.project ?? {}
            const cat = rel<Category>(p.category)
            const providers = (lead.assignments ?? []).map((a) => rel<Provider>(a.provider)).filter((x): x is Provider => !!x && x.status === 'published')
            const status = providers.length && ['new', 'to_call', 'qualified'].includes(lead.status ?? 'new') ? 'sent' : (lead.status ?? 'new')
            const st = STATUS[status] ?? STATUS.new
            return (
              <li key={lead.id} className="esp-card esp-lead">
                <div className="esp-lead-head">
                  <div>
                    <p className="esp-lead-ref">
                      {lead.reference} · envoyée le {formatDate(lead.createdAt)}
                    </p>
                    <h2>{cat?.name || p.otherCategory || lead.category || 'Besoin informatique'}</h2>
                  </div>
                  <span className={`by-status is-${st.tone}`}>{st.label}</span>
                </div>
                {p.description && <p className="esp-lead-desc">{p.description}</p>}
                <dl className="esp-facts">
                  {[
                    ['Budget', BUDGET.find((b) => b.value === p.budget)?.label],
                    ['Délai', TIMELINE.find((t) => t.value === p.timeline)?.label],
                    ['Code postal du site', p.postcode],
                  ]
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                </dl>
                <div className="by-providers">
                  <h3>Prestataires qui ont reçu votre projet</h3>
                  {providers.length ? (
                    <ul>
                      {providers.map((pr) => (
                        <li key={pr.id}>
                          <span>
                            <Link href={`/prestataire/${pr.slug}`}>{pr.name}</Link>
                            <span className="muted-s">
                              {' '}
                              · {(pr.types ?? []).map(tradeLabel).join(', ')}
                              {pr.city ? ` · ${pr.city}` : ''}
                            </span>
                          </span>
                          <Link className="link" href={`/prestataire/${pr.slug}#avis`}>
                            Donner mon avis <Icon name="star" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted-s">Pas encore : un conseiller choisit les prestataires adaptés à votre projet. Ils vous contacteront directement.</p>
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

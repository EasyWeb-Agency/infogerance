import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { OfferForm } from '@/components/EspaceForms'
import { Icon } from '@/components/Icons'
import { billingPortalAction, subscribeAction } from '@/app/(compte)/billing-actions'
import { getBilling, stripeEnabled } from '@/lib/billing'
import { PLAN_LABEL } from '@/lib/company'
import { getCompany, requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Offres' }

const FREE = [
  'Fiche entreprise complète, publiée après vérification',
  'Présence dans les pages de vos métiers, marques et régions',
  'Avis clients et réalisations sur votre fiche',
]
const PAID = [
  'Tout ce que comprend l’offre gratuite',
  'Achat des demandes de projets avec des crédits : coordonnées de l’acheteur dès l’achat',
  'Position sponsorisée en tête des pages classement de vos catégories, marquée « Sponsorisé »',
]

type Props = { searchParams: Promise<{ paiement?: string; demande?: string }> }

export default async function OfferPage({ searchParams }: Props) {
  const user = await requireUser('/espace/offre')
  if (user.role === 'buyer') redirect('/espace')
  const company = await getCompany(user)
  const plan = company?.doc.plan ?? 'free'
  const { paiement, demande: demandeRaw } = await searchParams
  const demande = Number(demandeRaw) > 0 && Number.isInteger(Number(demandeRaw)) ? Number(demandeRaw) : null
  const billing = await getBilling()
  const online = stripeEnabled() && company?.kind === 'provider'
  const plans = (billing.plans ?? []).filter((p) => p.priceLabel)
  const customer = company?.kind === 'provider' ? company.doc.billing?.stripeCustomerId : null
  const subStatus = company?.kind === 'provider' ? company.doc.billing?.subscriptionStatus : null
  const paymentIssue = subStatus === 'past_due' || subStatus === 'unpaid'

  return (
    <div className="esp-page">
      <header className="esp-head">
        <h1>Offres</h1>
        <p>
          Offre actuelle : <b>{PLAN_LABEL[plan]}</b>. <Link href="/tarifs">Voir tous les tarifs</Link>.{' '}
          {plans.length
            ? 'Les abonnements se résilient à tout moment depuis « Factures et abonnement ».'
            : 'Les formules payantes (Pro, Premium, Exclusif) et leurs tarifs vous sont présentés par l’équipe Quel Infogérant, selon vos catégories et vos régions.'}
        </p>
      </header>

      {demande && plan === 'free' && (
        <div className="esp-banner" role="status">
          <Icon name="info" />
          <div>
            <b>Abonnez-vous pour acheter cette demande et contacter l’acheteur.</b>
            <p>
              Choisissez une formule, mensuelle ou annuelle. Après le paiement, vous revenez directement sur la demande pour l’acheter.{' '}
              <Link href={`/espace/bourse#demande-${demande}`}>Revoir la demande</Link>
            </p>
          </div>
        </div>
      )}

      {paiement === 'ok' && (
        <div className="esp-banner esp-banner-ok" role="status">
          <Icon name="check" />
          <div>
            <b>Abonnement enregistré.</b>
            <p>Votre offre s’active dans quelques secondes ; la facture vous est envoyée par e-mail.</p>
          </div>
        </div>
      )}

      {paymentIssue && online && customer && (
        <div className="esp-banner esp-banner-warn" role="alert">
          <Icon name="bolt" />
          <div>
            <b>Le dernier paiement de votre abonnement a échoué.</b>
            <p>Stripe va réessayer automatiquement. Mettez à jour votre moyen de paiement pour garder votre offre.</p>
            <form action={billingPortalAction}>
              <button className="btn btn-primary btn-sm">Mettre à jour mon moyen de paiement</button>
            </form>
          </div>
        </div>
      )}

      <div className="esp-plans">
        <section className={`esp-card esp-plan-card${plan === 'free' ? ' is-current' : ''}`}>
          <p className="eyebrow-sm">Gratuit</p>
          <h2>Être référencé</h2>
          <ul className="esp-list">
            {FREE.map((f) => (
              <li key={f}>
                <Icon name="check" /> {f}
              </li>
            ))}
          </ul>
          {plan === 'free' && <p className="esp-current">Votre offre actuelle</p>}
        </section>
        <section className={`esp-card esp-plan-card is-dark${plan !== 'free' ? ' is-current' : ''}${demande ? ' is-target' : ''}`} id="sponsorise">
          <p className="eyebrow-sm">Pro · Premium · Exclusif</p>
          <h2>Être vu en premier</h2>
          <ul className="esp-list">
            {PAID.map((f) => (
              <li key={f}>
                <Icon name="check" /> {f}
              </li>
            ))}
          </ul>
          {plans.length ? (
            <ul className="esp-plan-list">
              {plans.map((p) => (
                <li key={p.id ?? p.plan}>
                  <span>
                    <b>{PLAN_LABEL[p.plan]}</b> · {p.priceLabel}
                    {p.monthlyCredits ? ` · ${p.monthlyCredits} crédits inclus par mois` : ''}
                  </span>
                  {online && plan !== p.plan && (
                    <span className="esp-plan-subs">
                      {p.stripePriceId && (
                        <form action={subscribeAction}>
                          <input type="hidden" name="plan" value={p.plan} />
                          <input type="hidden" name="period" value="monthly" />
                          {demande && <input type="hidden" name="demande" value={demande} />}
                          <button className="btn btn-primary btn-sm">Mensuel</button>
                        </form>
                      )}
                      {p.stripeAnnualPriceId && (
                        <form action={subscribeAction}>
                          <input type="hidden" name="plan" value={p.plan} />
                          <input type="hidden" name="period" value="annual" />
                          {demande && <input type="hidden" name="demande" value={demande} />}
                          <button className="btn btn-secondary btn-sm">Annuel{p.annualPriceLabel ? ` · ${p.annualPriceLabel}, facturé à l’année` : ''}</button>
                        </form>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="esp-plan-price">Tarif sur demande</p>
          )}
          {online && customer && (
            <div className="esp-plan-actions">
              <form action={billingPortalAction}>
                <button className="btn btn-secondary btn-sm">Factures et abonnement</button>
              </form>
            </div>
          )}
          {plan !== 'free' && <p className="esp-current">Votre offre actuelle : {PLAN_LABEL[plan]}</p>}
        </section>
      </div>

      <section className="esp-card esp-neutral">
        <Icon name="shield" />
        <div>
          <h2>Ce que l’offre ne change pas</h2>
          <p>
            Le classement des prestataires ne dépend jamais de l’offre souscrite. Les emplacements payants sont
            toujours signalés « Sponsorisé », et la vérification de l’entreprise est la même pour tous.
          </p>
        </div>
      </section>

      {plan === 'free' && (
        <section className="esp-card esp-form-sec" id="recontact">
          <div className="esp-form-head">
            <h2>Parler des offres payantes</h2>
            <p className="muted-s">L’équipe Quel Infogérant vous recontacte pour présenter les formules et les tarifs. Sans engagement.</p>
          </div>
          <OfferForm />
        </section>
      )}
    </div>
  )
}

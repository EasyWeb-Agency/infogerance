import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { buyCreditsAction } from '@/app/(compte)/billing-actions'
import { Icon } from '@/components/Icons'
import { creditBalance, creditHistory, getBilling, isSubscribed, savedCard, stripeEnabled } from '@/lib/billing'
import { BuyCreditsNowButton } from '@/components/MarketForms'
import { formatDate } from '@/lib/editorial'
import { getCompany, requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Crédits' }

const eur = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 })

type Props = { searchParams: Promise<{ paiement?: string; demande?: string }> }

export default async function CreditsPage({ searchParams }: Props) {
  const user = await requireUser('/espace/credits')
  const company = await getCompany(user)
  if (company?.kind !== 'provider') redirect('/espace')
  const { paiement, demande: demandeRaw } = await searchParams
  const demande = Number(demandeRaw) > 0 && Number.isInteger(Number(demandeRaw)) ? Number(demandeRaw) : null
  const [balance, history, billing] = await Promise.all([creditBalance(company.doc.id), creditHistory(company.doc.id), getBilling()])
  const bought = history.some((h) => h.kind === 'purchase' && (h.amount ?? 0) > 0)
  const packs = (billing.packs ?? []).filter((p) => p.credits > 0 && p.priceHt > 0 && !(p.firstPurchaseOnly && bought))
  const online = stripeEnabled()
  // Abonné avec une carte enregistrée chez Stripe : achat en un clic, sans repasser par la page de paiement.
  const card = online && isSubscribed(company.doc) ? await savedCard(company.doc) : null
  const BRANDS: Record<string, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', cartes_bancaires: 'CB' }
  const cardLabel = card ? `${BRANDS[card.brand] ?? card.brand} •••• ${card.last4}` : ''

  return (
    <div className="esp-page">
      <header className="esp-head">
        <h1>Crédits</h1>
        <p>Les crédits servent à acheter des demandes de projets. Ils n’expirent pas et ne changent rien au classement de votre fiche.</p>
      </header>

      {paiement === 'ok' && (
        <div className="esp-banner esp-banner-ok" role="status">
          <Icon name="check" />
          <div>
            <b>Paiement reçu.</b>
            <p>Vos crédits s’ajoutent au solde dans quelques secondes ; la facture vous est envoyée par e-mail.</p>
          </div>
        </div>
      )}

      <section className="esp-card mk-solde">
        <Icon name="coins" />
        <div>
          <p className="eyebrow-sm">Solde</p>
          <p className="mk-solde-num">
            {balance} crédit{Math.abs(balance) > 1 ? 's' : ''}
          </p>
        </div>
      </section>

      <section className="esp-card">
        <h2 className="esp-h">Acheter des crédits</h2>
        {!isSubscribed(company.doc) ? (
          <p className="muted-s">
            Les crédits servent à acheter des demandes, ce qui est réservé aux abonnés. <Link href="/espace/offre">Découvrir l’offre Partenaire</Link>
          </p>
        ) : null}
        {card && (
          <p className="muted-s mk-card-line">
            <Icon name="lock" /> Paiement en un clic avec votre carte {cardLabel}, celle de votre abonnement. Modifiable dans « Factures et abonnement ».
          </p>
        )}
        {!isSubscribed(company.doc) ? null : packs.length === 0 ? (
          <p className="muted-s">Les tarifs sont en cours de mise en place. L’équipe Quel Infogérant peut créditer votre compte sur facture.</p>
        ) : (
          <ul className="mk-packs">
            {packs.map((p, i) => (
              <li key={p.id ?? i} className="mk-pack">
                {p.note && <span className="esp-plan-tag">{p.note}</span>}
                <p className="mk-pack-credits">{p.credits} crédits</p>
                <p className="mk-pack-price">{eur(p.priceHt)}{billing.vatMention ? "" : " HT"}</p>
                <p className="muted-s">soit {eur(p.priceHt / p.credits)}{billing.vatMention ? "" : " HT"} le crédit</p>
                {online && card ? (
                  <>
                    <BuyCreditsNowButton
                      pack={(billing.packs ?? []).indexOf(p)}
                      label={`${eur(p.priceHt)}${billing.vatMention ? '' : ' HT'}`}
                      card={cardLabel}
                      demande={demande}
                    />
                    <form action={buyCreditsAction}>
                      <input type="hidden" name="pack" value={(billing.packs ?? []).indexOf(p)} />
                      {demande && <input type="hidden" name="demande" value={demande} />}
                      <button className="link mk-other-card">Payer avec une autre carte</button>
                    </form>
                  </>
                ) : online ? (
                  <form action={buyCreditsAction}>
                    <input type="hidden" name="pack" value={(billing.packs ?? []).indexOf(p)} />
                    {demande && <input type="hidden" name="demande" value={demande} />}
                    <button className="btn btn-primary btn-sm">Payer par carte</button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {!online && billing.transferNote && (
          <p className="mk-note">
            {billing.transferNote}{' '}
            <Link href="/espace/offre#recontact">Être recontacté</Link>
          </p>
        )}
      </section>

      <section className="esp-card">
        <h2 className="esp-h">Historique</h2>
        {history.length === 0 ? (
          <p className="muted-s">Aucun mouvement pour l’instant.</p>
        ) : (
          <table className="mk-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Libellé</th>
                <th>Crédits</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}>
                  <td>{formatDate(h.createdAt)}</td>
                  <td>{h.label}</td>
                  <td className={h.amount > 0 ? 'mk-plus' : 'mk-minus'}>
                    {h.amount > 0 ? '+' : '−'}
                    {Math.abs(h.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}

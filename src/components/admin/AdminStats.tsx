import type { Payload } from 'payload'
import { unstable_cache } from 'next/cache'
import { stripe } from '@/lib/billing'

/**
 * Accueil de l'admin : chiffre d'affaires (Stripe), demandes de devis et annuaire.
 * Le CA vient des factures payées dans Stripe (abonnements et crédits) ; il est remis à jour toutes les 10 minutes.
 */

const MONTHS = 12
const fmtEur = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} €`
const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
const monthLabel = (k: string) => new Date(`${k}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')

function lastMonths(n: number) {
  const out: string[] = []
  const d = new Date()
  d.setDate(1)
  for (let i = n - 1; i >= 0; i--) out.push(monthKey(new Date(d.getFullYear(), d.getMonth() - i, 1)))
  return out
}

type Revenue = { byMonth: Record<string, number>; mrr: number; subscriptions: number; mode: 'live' | 'test' | 'off'; error?: string }

const stripeRevenue = unstable_cache(
  async (): Promise<Revenue> => {
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) return { byMonth: {}, mrr: 0, subscriptions: 0, mode: 'off' }
    const mode = key.startsWith('sk_live') ? 'live' : 'test'
    try {
      const since = Math.floor(new Date(new Date().getFullYear(), new Date().getMonth() - (MONTHS - 1), 1).getTime() / 1000)
      const byMonth: Record<string, number> = {}
      for await (const inv of stripe().invoices.list({ status: 'paid', created: { gte: since }, limit: 100 })) {
        const paidAt = inv.status_transitions?.paid_at ?? inv.created
        const k = monthKey(new Date(paidAt * 1000))
        byMonth[k] = (byMonth[k] ?? 0) + inv.amount_paid / 100
      }
      let mrr = 0
      let subscriptions = 0
      for await (const sub of stripe().subscriptions.list({ status: 'active', limit: 100 })) {
        subscriptions++
        for (const item of sub.items.data) {
          const price = item.price
          const amount = ((price.unit_amount ?? 0) / 100) * (item.quantity ?? 1)
          const months = price.recurring?.interval === 'year' ? 12 : price.recurring?.interval === 'week' ? 12 / 52 : 1
          mrr += amount / months / (price.recurring?.interval_count ?? 1)
        }
      }
      return { byMonth, mrr, subscriptions, mode }
    } catch (err) {
      return { byMonth: {}, mrr: 0, subscriptions: 0, mode, error: (err as Error).message }
    }
  },
  ['admin-stripe-revenue'],
  { revalidate: 600 },
)

const card: React.CSSProperties = { padding: '14px 16px', border: '1px solid var(--theme-elevation-150)', borderRadius: 6 }
const big: React.CSSProperties = { display: 'block', fontSize: 26, fontWeight: 800, lineHeight: 1.15 }
const small: React.CSSProperties = { display: 'block', fontSize: 12.5, opacity: 0.7, marginTop: 2 }
const grid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 12 }

function Kpi({ value, label, hint, href }: { value: string | number; label: string; hint?: string; href?: string }) {
  const inner = (
    <>
      <span style={big}>{value}</span>
      <span style={{ display: 'block', fontWeight: 600, marginTop: 4 }}>{label}</span>
      {hint ? <span style={small}>{hint}</span> : null}
    </>
  )
  return href ? (
    <a href={href} style={{ ...card, display: 'block', textDecoration: 'none', color: 'inherit' }}>
      {inner}
    </a>
  ) : (
    <div style={card}>{inner}</div>
  )
}

function Bars({ data, format, title }: { data: { k: string; v: number }[]; format: (n: number) => string; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.v))
  return (
    <div style={{ ...card, marginTop: 12 }}>
      <span style={{ display: 'block', fontWeight: 600, marginBottom: 10 }}>{title}</span>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${data.length},minmax(0,1fr))`, gap: 6, alignItems: 'end', height: 150 }}>
        {data.map((d) => (
          <div key={d.k} title={`${monthLabel(d.k)} : ${format(d.v)}`} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', minWidth: 0 }}>
            <span style={{ fontSize: 11, textAlign: 'center', marginBottom: 3, opacity: d.v ? 0.85 : 0.35, whiteSpace: 'nowrap', overflow: 'hidden' }}>{d.v ? format(d.v) : '0'}</span>
            <div style={{ height: `${Math.max(d.v ? 4 : 1, (d.v / max) * 110)}px`, background: d.v ? '#2F6FEB' : 'var(--theme-elevation-150)', borderRadius: '3px 3px 0 0' }} />
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${data.length},minmax(0,1fr))`, gap: 6, marginTop: 6 }}>
        {data.map((d) => (
          <span key={d.k} style={{ fontSize: 11, textAlign: 'center', opacity: 0.7 }}>
            {monthLabel(d.k)}
          </span>
        ))}
      </div>
    </div>
  )
}

export async function AdminStats({ payload }: { payload: Payload }) {
  const months = lastMonths(MONTHS)
  const thisMonth = months[months.length - 1]
  const prevMonth = months[months.length - 2]
  const monthStart = new Date(`${thisMonth}-01T00:00:00`).toISOString()
  const count = async (collection: 'leads' | 'reviews' | 'users' | 'providers', where: Record<string, unknown> = {}) =>
    (await payload.count({ collection, where: where as never, overrideAccess: true }).catch(() => ({ totalDocs: 0 }))).totalDocs

  const [revenue, leadDocs, credits] = await Promise.all([
    stripeRevenue(),
    payload
      .find({
        collection: 'leads',
        where: { createdAt: { greater_than_equal: new Date(`${months[0]}-01T00:00:00`).toISOString() } },
        limit: 5000,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        select: { createdAt: true, status: true, type: true },
      })
      .catch(() => ({ docs: [] as { createdAt: string; status?: string | null; type?: string | null }[] })),
    payload
      .find({ collection: 'credits', where: { kind: { equals: 'purchase' } }, limit: 5000, depth: 0, overrideAccess: true, pagination: false, select: { amount: true, createdAt: true } })
      .catch(() => ({ docs: [] as { amount: number; createdAt: string }[] })),
  ])

  const [leadsTotal, providersPublished, providersClaimed, providersPaid, providersNew, providersDraft, buyers, reviewsPublished, reviewsPending] =
    await Promise.all([
      count('leads'),
      count('providers', { status: { equals: 'published' } }),
      count('providers', { claimed: { equals: true } }),
      count('providers', { plan: { not_equals: 'free' } }),
      count('providers', { createdAt: { greater_than_equal: monthStart } }),
      count('providers', { status: { equals: 'draft' } }),
      count('users', { role: { equals: 'buyer' } }),
      count('reviews', { status: { equals: 'published' } }),
      count('reviews', { status: { equals: 'pending' } }),
    ])

  // CA
  const ca = months.map((k) => ({ k, v: revenue.byMonth[k] ?? 0 }))
  const ca12 = ca.reduce((s, d) => s + d.v, 0)
  const caThis = revenue.byMonth[thisMonth] ?? 0
  const caPrev = revenue.byMonth[prevMonth] ?? 0

  // Demandes (hors spam)
  const leads = (leadDocs.docs as { createdAt: string; status?: string | null; type?: string | null }[]).filter((l) => l.status !== 'spam')
  const leadsBy = months.map((k) => ({ k, v: leads.filter((l) => monthKey(new Date(l.createdAt)) === k).length }))
  const leadsThis = leadsBy[leadsBy.length - 1].v
  const leadsPrev = leadsBy[leadsBy.length - 2].v
  const sent = leads.filter((l) => l.status === 'sent' || l.status === 'won').length
  const won = leads.filter((l) => l.status === 'won').length
  const creditsSold = (credits.docs as { amount: number }[]).reduce((s, c) => s + (c.amount ?? 0), 0)

  const trend = (a: number, b: number) => (b ? `${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)} % vs mois dernier` : a ? 'premier mois avec activité' : 'aucune activité le mois dernier')

  return (
    <section style={{ margin: '0 0 32px' }}>
      <h2 style={{ fontSize: 20, margin: '0 0 4px' }}>Tableau de bord</h2>
      <p style={{ margin: '0 0 14px', opacity: 0.7, fontSize: 13 }}>
        Chiffre d’affaires : factures payées dans Stripe{revenue.mode === 'test' ? ' — mode test, paiements fictifs' : ''}
        {revenue.mode === 'off' ? ' — Stripe non configuré' : ''}. Mis à jour toutes les 10 minutes.
        {revenue.error ? ` Stripe indisponible : ${revenue.error}` : ''}
      </p>

      <h3 style={{ fontSize: 15, margin: '0 0 8px' }}>Chiffre d’affaires</h3>
      <div style={grid}>
        <Kpi value={fmtEur(caThis)} label="Ce mois-ci" hint={trend(caThis, caPrev)} />
        <Kpi value={fmtEur(caPrev)} label="Mois dernier" />
        <Kpi value={fmtEur(ca12)} label="12 derniers mois" />
        <Kpi value={fmtEur(revenue.mrr)} label="Revenu mensuel récurrent" hint={`${revenue.subscriptions} abonnement${revenue.subscriptions > 1 ? 's' : ''} Partenaire actif${revenue.subscriptions > 1 ? 's' : ''}`} />
        <Kpi value={creditsSold.toLocaleString('fr-FR')} label="Crédits vendus" hint="depuis le lancement" href="/admin/collections/credits" />
      </div>
      <Bars data={ca} format={(n) => (n >= 1000 ? `${(n / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} k€` : `${Math.round(n)} €`)} title="CA par mois (12 mois)" />

      <h3 style={{ fontSize: 15, margin: '22px 0 8px' }}>Demandes de devis</h3>
      <div style={grid}>
        <Kpi value={leadsThis} label="Ce mois-ci" hint={trend(leadsThis, leadsPrev)} href="/admin/collections/leads" />
        <Kpi value={leadsPrev} label="Mois dernier" />
        <Kpi value={leadsTotal} label="Depuis le lancement" hint="toutes demandes, spam compris" href="/admin/collections/leads" />
        <Kpi value={leads.length ? `${Math.round((sent / leads.length) * 100)} %` : '—'} label="Transmises aux prestataires" hint={`${sent} sur ${leads.length} (12 mois, hors spam)`} />
        <Kpi value={won} label="Gagnées" hint="statut « Gagné », 12 mois" />
      </div>
      <Bars data={leadsBy} format={(n) => String(n)} title="Demandes par mois (12 mois, hors spam)" />

      <h3 style={{ fontSize: 15, margin: '22px 0 8px' }}>Annuaire et audience</h3>
      <div style={grid}>
        <Kpi value={providersPublished} label="Prestataires en ligne" hint={`${providersNew} ajouté${providersNew > 1 ? 's' : ''} ce mois-ci · ${providersDraft} en brouillon`} href="/admin/collections/providers" />
        <Kpi value={providersClaimed} label="Fiches revendiquées" hint="un compte entreprise les gère" />
        <Kpi value={providersPaid} label="Prestataires Partenaire" hint="offre payante" />
        <Kpi value={buyers} label="Comptes entreprises" href="/admin/collections/users" />
        <Kpi value={reviewsPublished} label="Avis publiés" hint={`${reviewsPending} en attente de modération`} href="/admin/collections/reviews" />
      </div>
    </section>
  )
}

import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import { QuoteFunnel, type QuoteAccount } from '@/components/QuoteFunnel'
import { getSessionUser } from '@/lib/session'
import { splitName, topicFromService } from '@/lib/quote'
import { getServicesTree } from '@/lib/catalog'
import { getProvider } from '@/lib/providers'

export const metadata: Metadata = withOg(
  {
    title: 'Demande de devis infogérance et maintenance informatique',
    description:
      'Décrivez votre besoin en 2 minutes : un conseiller vous rappelle et transmet votre demande à 3 prestataires informatiques au plus. Gratuit et sans engagement.',
    alternates: { canonical: '/devis' },
  },
  { heading: 'Recevez gratuitement 3 devis de prestataires informatiques', kicker: 'Gratuit et sans engagement' },
)

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 80)

export default async function QuotePage({ searchParams }: Props) {
  const sp = await searchParams
  const [services, user] = await Promise.all([getServicesTree().then((t) => t.map((n) => n.service)).catch(() => []), getSessionUser()])
  const hubs = services.filter((s) => !s.parent && s.slug !== 'prestataires-informatiques').map((s) => ({ value: s.slug ?? '', label: s.name }))
  const list = hubs.length
    ? hubs
    : [
        { value: 'infogerance', label: 'Infogérance' },
        { value: 'maintenance-informatique', label: 'Maintenance informatique' },
        { value: 'cybersecurite', label: 'Cybersécurité' },
      ]
  const besoin = one(sp.besoin)
  const cp = (one(sp.cp) ?? '').replace(/\D/g, '').slice(0, 5)
  const providerSlug = one(sp.prestataire)
  const provider = providerSlug ? await getProvider(providerSlug).catch(() => null) : null
  // Connecté : les coordonnées viennent du compte, on ne les redemande pas.
  const account: QuoteAccount | null = user
    ? { ...splitName(user.name, user.email), email: user.email, phone: user.phone ?? '', company: user.companyName ?? '' }
    : null
  return (
    <QuoteFunnel
      services={list}
      initial={{
        topic: topicFromService(besoin) || undefined,
        postcode: cp,
        provider: provider ? { slug: provider.slug ?? '', name: provider.name } : null,
      }}
      account={account}
      emailOn={Boolean(process.env.RESEND_API_KEY) || process.env.NODE_ENV !== 'production'}
    />
  )
}

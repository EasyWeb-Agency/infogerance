import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import { notFound } from 'next/navigation'
import { ProviderProfile } from '@/components/ProviderProfile'
import { getProvider, providerIndexable, regionLabel, tradeLabel, TRADES } from '@/lib/providers'

export const revalidate = 3600

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getProvider((await params).slug)
  if (!p) return {}
  const main = TRADES.find((t) => t.value === p.types?.[0])
  const place = [p.city, regionLabel(p.region)].filter(Boolean).join(', ')
  const title = p.seo?.title || `${p.name} : avis, ${main ? tradeLabel(main.value).toLowerCase() : 'prestataire informatique'}${place ? ` (${p.city ?? regionLabel(p.region)})` : ''}`
  const description = p.seo?.description || (p.summary ?? '').slice(0, 155)
  return withOg({
    title,
    description,
    alternates: { canonical: `/prestataire/${p.slug}` },
    robots: providerIndexable(p) ? { index: true, follow: true } : { index: false, follow: true },
  }, { kicker: [tradeLabel(p.types?.[0] ?? 'msp'), p.city ?? regionLabel(p.region)].filter(Boolean).join(' · '), heading: p.name })
}

export default async function ProviderPage({ params }: Params) {
  const p = await getProvider((await params).slug)
  if (!p) notFound()
  return <ProviderProfile p={p} />
}

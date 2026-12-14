import type { Metadata } from 'next'
import { DirectoryPage } from '@/components/DirectoryPage'
import { loadServicePage, requireServicePage, serviceDirectoryProps, serviceMetadata } from '@/lib/service-page'

export const revalidate = 3600
export const dynamicParams = true
export async function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ service: string; segment: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { service, segment } = await params
  const d = await loadServicePage(service, segment)
  return d ? serviceMetadata(d) : {}
}

/** Sous-service (/infogerance/cloud) ou page ville (/infogerance/toulouse). */
export default async function ServiceSegmentPage({ params }: Props) {
  const { service, segment } = await params
  const d = await requireServicePage(service, segment)
  return <DirectoryPage {...serviceDirectoryProps(d)} />
}

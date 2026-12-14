import type { Metadata } from 'next'
import { DirectoryPage } from '@/components/DirectoryPage'
import { loadServicePage, requireServicePage, serviceDirectoryProps, serviceMetadata } from '@/lib/service-page'

export const revalidate = 3600
export const dynamicParams = true
export async function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ service: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await loadServicePage((await params).service)
  return d ? serviceMetadata(d) : {}
}

export default async function ServicePage({ params }: Props) {
  const d = await requireServicePage((await params).service)
  return <DirectoryPage {...serviceDirectoryProps(d)} />
}

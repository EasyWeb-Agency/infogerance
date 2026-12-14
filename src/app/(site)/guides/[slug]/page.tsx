import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { getClient } from '@/lib/catalog'
import { getArticles } from '@/lib/editorial'
import type { Article } from '@/payload-types'
import { ArticleView, articleMetadata } from './article-view'

export const revalidate = 3600

type Params = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const all = await getArticles().catch(() => [])
  return all.filter((a) => !a.path).map((a) => ({ slug: a.slug ?? '' }))
}

async function load(params: Params['params']) {
  const { slug } = await params
  const payload = await getClient()
  const res = await payload.find({ collection: 'articles', where: { status: { equals: 'published' }, slug: { equals: slug } }, depth: 2, limit: 1 })
  return (res.docs[0] as Article | undefined) ?? null
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const article = await load(params)
  return article ? articleMetadata(article) : {}
}

/** Guide : /guides/{slug} (arborescence : /guides/prix-infogerance…). */
export default async function GuidePage({ params }: Params) {
  const article = await load(params)
  if (!article) notFound()
  if (article.path) permanentRedirect(`/${article.path}`)
  return <ArticleView article={article} />
}

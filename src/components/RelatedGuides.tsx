import Link from 'next/link'
import { getClient } from '@/lib/catalog'
import { articleHref } from '@/lib/editorial'
import type { Article } from '@/payload-types'
import { Icon } from './Icons'

/**
 * Guides rattachés à une ou plusieurs catégories : liens du classement vers ses guides (maillage du cocon),
 * le guide renvoyant lui-même vers le classement.
 */
export async function RelatedGuides({ categoryIds, title }: { categoryIds: number[]; title: string }) {
  if (!categoryIds.length) return null
  const payload = await getClient()
  const { docs } = await payload.find({
    collection: 'articles',
    where: { and: [{ status: { equals: 'published' } }, { categories: { in: categoryIds } }] },
    sort: '-publishedAt',
    limit: 24,
    depth: 0,
    select: { title: true, slug: true, type: true, path: true, excerpt: true },
  })
  if (!docs.length) return null
  // Guides prix en premier (requêtes « prix » très recherchées), puis les plus récents ; 8 liens au plus.
  const isPrice = (a: Pick<Article, 'path' | 'title'>) => /(^|\/)prix$/.test(a.path ?? '') || /^prix\b|\bprix d/i.test(a.title)
  const list = [...(docs as Article[])].sort((a, b) => Number(isPrice(b)) - Number(isPrice(a))).slice(0, 8)
  return (
    <section className="sec-tight">
      <div className="wrap">
        <h2 className="h2">{title}</h2>
        <ul className="rg-list">
          {list.map((a) => (
            <li key={a.id}>
              <Link href={articleHref(a)}>
                <strong>{a.title}</strong>
                {a.excerpt && <span>{a.excerpt.length > 140 ? `${a.excerpt.slice(0, 137).trimEnd()}…` : a.excerpt}</span>}
                <em>
                  Lire le guide <Icon name="arrow" />
                </em>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

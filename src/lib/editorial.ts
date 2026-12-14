import { cache } from 'react'
import { ARTICLE_TYPES } from '../collections/Editorial'
import type { Article } from '../payload-types'

/** Événements : pas de collection pour Quel Infogérant (type conservé pour les gabarits d'e-mail). */
export type Event = { id: number; name: string; slug?: string | null; startDate: string; endDate?: string | null; city?: string | null; country?: string | null; summary?: string | null; updatedAt?: string }
import { getClient, rel, type Media } from './catalog'

export type { Article }
export { ARTICLE_TYPES }

export type ArticleType = (typeof ARTICLE_TYPES)[number]
export const typeBySegment = (segment: string) => ARTICLE_TYPES.find((t) => t.segment === segment)
export const typeByValue = (value?: string | null) => ARTICLE_TYPES.find((t) => t.value === value) ?? ARTICLE_TYPES[0]
export const articleHref = (a: Pick<Article, 'type' | 'slug'> & { path?: string | null }) =>
  a.path ? `/${a.path}` : `/guides/${a.slug}`
export const eventHref = (e: Pick<Event, 'slug'>) => `/guides/${e.slug}`

export const imageOf = (m: unknown, size: 'card' | 'hero' = 'card') => {
  const media = rel<Media>(m)
  if (!media) return null
  const sizes = media.sizes as Record<string, { url?: string | null } | undefined> | undefined
  return { url: sizes?.[size]?.url || media.url || '', alt: media.alt || '', credit: (media as { credit?: string | null }).credit || '' }
}

export const getArticles = cache(async (type?: string, limit = 50) => {
  const payload = await getClient()
  const res = await payload.find({
    collection: 'articles',
    where: { status: { equals: 'published' }, ...(type ? { type: { equals: type } } : {}) },
    sort: '-publishedAt',
    depth: 1,
    limit,
  })
  return res.docs as Article[]
})

export const getArticle = cache(async (type: string, slug: string) => {
  const payload = await getClient()
  const res = await payload.find({
    collection: 'articles',
    where: { status: { equals: 'published' }, type: { equals: type }, slug: { equals: slug } },
    depth: 2,
    limit: 1,
  })
  return (res.docs[0] as Article | undefined) ?? null
})

/** Article publié à une URL à la racine (champ path). */
export const getArticleByPath = cache(async (path: string) => {
  const payload = await getClient()
  const res = await payload.find({ collection: 'articles', where: { status: { equals: 'published' }, path: { equals: path } }, depth: 2, limit: 1 })
  return (res.docs[0] as Article | undefined) ?? null
})

const today = () => new Date(new Date().toDateString())

export const getEvents = cache(async () => ({ upcoming: [] as Event[], past: [] as Event[] }))

export const isPast = (e: Event) => new Date(e.endDate || e.startDate).getTime() < today().getTime()

const fmt = (d: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...opts }).format(new Date(d))

export const formatDate = (d?: string | null) => (d ? fmt(d, { day: 'numeric', month: 'long', year: 'numeric' }) : '')

/** « du 15 au 18 mars 2027 », « le 4 juin 2027 », « du 30 juin au 2 juillet 2027 ». */
export function formatRange(start: string, end?: string | null) {
  if (!end || fmt(start, { dateStyle: 'short' }) === fmt(end, { dateStyle: 'short' })) return `le ${formatDate(start)}`
  const sameMonth = fmt(start, { month: 'long', year: 'numeric' }) === fmt(end, { month: 'long', year: 'numeric' })
  const sameYear = fmt(start, { year: 'numeric' }) === fmt(end, { year: 'numeric' })
  const from = sameMonth ? fmt(start, { day: 'numeric' }) : sameYear ? fmt(start, { day: 'numeric', month: 'long' }) : formatDate(start)
  return `du ${from} au ${formatDate(end)}`
}

export const dateBadge = (d: string) => ({ day: fmt(d, { day: 'numeric' }), month: fmt(d, { month: 'short' }).replace('.', '') })

/** Temps de lecture estimé à partir du contenu Lexical (230 mots/min). */
export function readingTime(content: unknown) {
  let words = 0
  const walk = (n: unknown) => {
    if (!n || typeof n !== 'object') return
    const node = n as { text?: string; children?: unknown[]; root?: unknown }
    if (typeof node.text === 'string') words += node.text.split(/\s+/).filter(Boolean).length
    if (node.root) walk(node.root)
    node.children?.forEach(walk)
  }
  walk(content)
  return Math.max(1, Math.round(words / 230))
}

/** Titres H2 du contenu, pour le sommaire. */
export function headings(content: unknown): { id: string; text: string }[] {
  const root = (content as { root?: { children?: { type?: string; tag?: string; children?: { text?: string }[] }[] } })?.root
  return (root?.children ?? [])
    .filter((n) => n.type === 'heading' && n.tag === 'h2')
    .map((n) => {
      const text = (n.children ?? []).map((c) => c.text ?? '').join('')
      return { id: anchor(text), text }
    })
}

export const anchor = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

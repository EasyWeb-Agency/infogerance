import Link from 'next/link'
import { Icon } from './Icons'
import {
  ARTICLE_TYPES,
  articleHref,
  dateBadge,
  eventHref,
  formatDate,
  formatRange,
  imageOf,
  isPast,
  readingTime,
  typeByValue,
  type Article,
  type Event,
} from '@/lib/editorial'

/** Onglets de la rubrique Ressources. */
export function ResourceTabs({ current }: { current: 'all' | 'guides' | 'analyses' | 'actualites' | 'salons' }) {
  const tabs = [
    { key: 'all', label: 'Tout', href: '/ressources' },
    ...ARTICLE_TYPES.map((t) => ({ key: t.segment, label: t.plural, href: `/ressources/${t.segment}` })),
    { key: 'salons', label: 'Salons et événements', href: '/salons' },
  ]
  return (
    <nav className="rtabs" aria-label="Rubriques">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} className={t.key === current ? 'is-current' : ''} aria-current={t.key === current ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  )
}

export function ArticleCard({ article, featured = false }: { article: Article; featured?: boolean }) {
  const img = imageOf(article.cover, featured ? 'hero' : 'card')
  const type = typeByValue(article.type)
  return (
    <article className={`acard${featured ? ' acard-featured' : ''}`}>
      <div className="acard-img">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.url} alt="" loading={featured ? 'eager' : 'lazy'} />
        ) : (
          <span className="acard-ph" aria-hidden="true">
            <Icon name="book" />
          </span>
        )}
        <span className="badge">{type.label}</span>
      </div>
      <div className="acard-body">
        <h3>
          <Link href={articleHref(article)}>{article.title}</Link>
        </h3>
        <p>{article.excerpt}</p>
        <p className="acard-meta">
          {formatDate(article.publishedAt)} · {readingTime(article.content)} min de lecture
        </p>
      </div>
    </article>
  )
}

export function EventRow({ event }: { event: Event }) {
  const b = dateBadge(event.startDate)
  const past = isPast(event)
  return (
    <li className={`erow${past ? ' is-past' : ''}`}>
      <span className="erow-date" aria-hidden="true">
        <b>{b.day}</b>
        <span>{b.month}</span>
      </span>
      <div className="erow-body">
        <h3>
          <Link href={eventHref(event)}>{event.name}</Link>
        </h3>
        <p className="erow-meta">
          {formatRange(event.startDate, event.endDate)}
          {event.city ? ` · ${event.city}` : ''}
          {event.country && event.country !== 'France' ? ` (${event.country})` : ''}
          {past && <span className="erow-tag">Terminé</span>}
        </p>
        <p className="erow-summary">{event.summary}</p>
      </div>
      <span className="erow-go" aria-hidden="true">
        <Icon name="arrow" />
      </span>
    </li>
  )
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  )
}

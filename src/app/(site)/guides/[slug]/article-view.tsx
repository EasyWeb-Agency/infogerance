import { SITE_URL } from '@/lib/site-url'
import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import { categoryHref } from '@/lib/urls'
import Link from 'next/link'
import { Breadcrumb } from '@/components/Breadcrumb'
import { ArticleCard } from '@/components/Editorial'
import { Faq } from '@/components/Faq'
import { Icon } from '@/components/Icons'
import { FinalCta } from '@/components/Landing'
import { Prose } from '@/components/Prose'
import { YouTubeLite } from '@/components/YouTubeLite'
import { rel, type Category } from '@/lib/catalog'
import {
  articleHref,
  formatDate,
  getArticle,
  getArticles,
  headings,
  imageOf,
  readingTime,
  typeByValue,
} from '@/lib/editorial'
import type { Article } from '@/payload-types'

export function articleMetadata(article: Article): Metadata {
  const img = imageOf(article.cover, 'hero')
  const force = article.seo?.forceIndex ?? 'auto'
  return withOg({
    title: article.seo?.title || article.title,
    description: article.seo?.description || article.excerpt,
    alternates: { canonical: articleHref(article) },
    robots: force === 'noindex' ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { type: 'article', title: article.title, description: article.excerpt, images: img ? [img.url] : undefined },
  }, { kicker: typeByValue(article.type).label, heading: article.title, image: img?.url, type: 'article' })
}

/** Vue d'un article : à son adresse /guides/{slug} ou à une URL à la racine (champ path). */
export async function ArticleView({ article }: { article: Article }) {
  const t = typeByValue(article.type)
  const img = imageOf(article.cover, 'hero')
  const toc = headings(article.content)
  const categories = ((article.categories ?? []) as unknown[]).map((c) => rel<Category>(c)).filter((c): c is Category => !!c)
  const related = (await getArticles(undefined, 4)).filter((a) => a.id !== article.id).slice(0, 3)
  const faq = (article.faq ?? []).map((f) => ({ q: f.question, a: f.answer }))
  const firstCat = categories[0]
  const catParent = firstCat ? rel<Category>(firstCat.parent) : null

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.excerpt,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      author: { '@type': 'Organization', name: article.authorName || 'Quel Infogérant' },
      publisher: { '@type': 'Organization', name: 'Quel Infogérant', logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.png` } },
      image: img?.url ? (img.url.startsWith('http') ? img.url : `${SITE_URL}${img.url}`) : undefined,
      mainEntityOfPage: `${SITE_URL}${articleHref(article)}`,
      inLanguage: 'fr-FR',
    },
    faq.length && {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ].filter(Boolean)

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="page-head ahead">
        <div className="wrap">
          <Breadcrumb
            items={[
              { href: '/', label: 'Accueil' },
              { href: '/guides', label: 'Guides' },
              { label: article.title },
            ]}
          />
          <p className="eyebrow-sm">{t.label}</p>
          <h1>{article.title}</h1>
          <p className="lead">{article.excerpt}</p>
          <p className="ameta">
            {article.authorName || 'La rédaction Quel Infogérant'} · {formatDate(article.publishedAt)} · {readingTime(article.content)} min de lecture
          </p>
        </div>
      </div>

      <div className="wrap alayout">
        <article className="amain">
          {img && (
            <figure className="acover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.alt} />
              {img.credit && <figcaption>Photo : {img.credit}</figcaption>}
            </figure>
          )}
          <Prose content={article.content} />

          {categories.some((c) => c.path) && (
            <aside className="art-compare">
              <p className="eyebrow-sm">Comparer les prestataires</p>
              <ul>
                {categories
                  .filter((c) => c.path)
                  .map((c) => (
                    <li key={c.id}>
                      <Link href={categoryHref(c)}>
                        Comparer les {c.name.toLowerCase()} <Icon name="arrow" />
                      </Link>
                    </li>
                  ))}
              </ul>
            </aside>
          )}

          {(article.videos?.length ?? 0) > 0 && (
            <section className="asec">
              <h2 className="h2" id="videos">
                En vidéo
              </h2>
              <div className="yt-grid">
                {article.videos!.map((v) => (
                  <YouTubeLite key={v.youtubeId} id={v.youtubeId} title={v.title} channel={v.channel} />
                ))}
              </div>
            </section>
          )}

          {faq.length > 0 && (
            <section className="asec">
              <h2 className="h2">Questions fréquentes</h2>
              <Faq items={faq} />
            </section>
          )}

          {(article.sources?.length ?? 0) > 0 && (
            <section className="asec asources">
              <h2>Sources</h2>
              <ul>
                {article.sources!.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener nofollow">
                      {s.label}
                    </a>
                    {s.checkedAt ? ` · consulté le ${formatDate(s.checkedAt)}` : ''}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <aside className="aside">
          {toc.length > 1 && (
            <nav className="atoc" aria-label="Sommaire">
              <p className="atoc-title">Sommaire</p>
              <ol>
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <div className="mm-help aside-cta">
            <div className="mm-help-body">
              <p className="mm-help-title">Un projet en tête ?</p>
              <p>Décrivez votre besoin : un conseiller Quel Infogérant le relit et vous propose jusqu’à 3 prestataires adaptés.</p>
              <Link className="mm-help-link" href={firstCat ? `/devis?categorie=${firstCat.slug}` : '/devis'}>
                Déposer mon projet <Icon name="arrow" />
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="sec-tight">
          <div className="wrap">
            <h2 className="h2">À lire aussi</h2>
            <div className="rgrid rgrid-plain">
              {related.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </div>
          </div>
        </section>
      )}

      <FinalCta
        title="Passez de la lecture au projet"
        text="Décrivez votre besoin : un conseiller Quel Infogérant vous rappelle et vous propose jusqu’à 3 prestataires adaptés."
      />
    </>
  )
}

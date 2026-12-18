import Link from 'next/link'
import { Breadcrumb } from '@/components/Breadcrumb'
import { Faq } from '@/components/Faq'
import { FounderAvatar } from '@/components/Founder'
import { Icon } from '@/components/Icons'
import { GoogleRating } from '@/components/GoogleRating'
import { FinalCta } from '@/components/Landing'
import { PlainText } from '@/components/PlainText'
import { ProjectPortfolio } from '@/components/ProjectPortfolio'
import { ProviderCard } from '@/components/ProviderCard'
import { ReviewForm, Stars } from '@/components/ReviewForm'
import { providerRating } from '@/lib/billing'
import { categoryHref, QUOTE_URL } from '@/lib/urls'
import { logoUrl, rel, type Category } from '@/lib/catalog'
import { FRENCH_REGIONS } from '@/lib/fields'
import { visibleProjects } from '@/lib/projects'
import { languageLabels } from '@/lib/languages'
import type { Media, Provider, Sector } from '@/payload-types'
import { getAllProviders, regionLabel, tradeLabel, TRADES } from '@/lib/providers'

const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : null)
const listFr = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} et ${items[items.length - 1]}`)

/**
 * Fiche publique d'un prestataire, sur le modèle des fiches agence de La Fabrique du Net (et des fiches robot) :
 * bannière et identité, onglets collants, sections, bloc devis à droite.
 * `preview` : aperçu de l'entreprise depuis son espace (fiche publiée ou non).
 */
/** Initiales pour l'encart logo quand l'entreprise n'a pas de logo. */
const initials = (name: string) =>
  name
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')

/** Certains textes importés contiennent des entités HTML (&rsquo;, &#039;) : on les décode à l'affichage. */
const decode = (t: string) =>
  t
    .replace(/&rsquo;|&lsquo;|&#039;|&#39;|&apos;/g, '’')
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')

export async function ProviderProfile({ p: raw, preview = false }: { p: Provider; preview?: boolean }) {
  const p: Provider = raw.summary ? { ...raw, summary: decode(raw.summary) } : raw
  const main = TRADES.find((t) => t.value === p.types?.[0]) ?? TRADES[0]
  const region = regionLabel(p.region)
  const place = [p.city, region].filter(Boolean).join(', ')
  const sectors = (p.sectors ?? []).map((s) => rel<Sector>(s)).filter((s): s is Sector => !!s)
  const projects = visibleProjects(p)
  const bannerMedia = rel<Media>(p.banner)
  const banner = bannerMedia?.url ? { url: bannerMedia.url, alt: bannerMedia.alt || `Bannière ${p.name}`, width: bannerMedia.width, height: bannerMedia.height } : null
  const logo = logoUrl(p)
  const cats = (p.categories ?? []).map((c) => rel<Category>(c)).filter((c): c is Category => !!c)
  const areas = (p.serviceArea ?? []).includes('france')
    ? ['France entière']
    : (p.serviceArea ?? []).map((r) => FRENCH_REGIONS.find((x) => x.value === r)?.label).filter((x): x is string => !!x)
  // Entreprise abonnée : sa fiche n'affiche pas d'entreprises concurrentes (le classement des annuaires, lui, ne change pas).
  const subscribed = !!p.plan && p.plan !== 'free'
  const peers = subscribed ? [] : (await getAllProviders()).filter((o) => o.id !== p.id && region && o.region === p.region && (o.types ?? []).includes(main.value)).slice(0, 3)
  const rating = await providerRating(p.id)
  const avg = rating.average ? rating.average.toFixed(1).replace('.', ',') : null
  const trades = (p.types ?? []).map(tradeLabel)
  const langs = languageLabels(p.languages)

  // Questions fréquentes tirées uniquement des informations de la fiche.
  const faq = [
    p.foundedYear ? { q: `Depuis quand ${p.name} existe-t-elle ?`, a: `${p.name} a été créée en ${p.foundedYear}${p.city ? ` et elle est installée à ${p.city}` : ''}.` } : null,
    areas.length ? { q: `Où intervient ${p.name} ?`, a: `${p.name} intervient ${areas[0] === 'France entière' ? 'dans toute la France' : `en ${listFr(areas)}`}${place ? `, depuis ${place}` : ''}.` } : null,
    trades.length ? { q: `Quels sont les métiers de ${p.name} ?`, a: `${listFr(trades.map((t) => t.toLowerCase()))}${cats.length ? `, pour ${listFr(cats.map((c) => c.name.toLowerCase()))}` : ''}.`.replace(/^./, (c) => c.toUpperCase()) } : null,
    { q: `Comment obtenir un devis de ${p.name} ?`, a: `Décrivez votre projet dans le formulaire de cette page : un conseiller Quel Infogérant vous rappelle et transmet votre demande à 3 prestataires au plus, dont ${p.name} si elle correspond. C’est gratuit et sans engagement.` },
  ].filter((x): x is { q: string; a: string } => !!x)

  const sections = [
    { id: 'presentation', label: 'Présentation' },
    projects.length ? { id: 'realisations', label: `Réalisations (${projects.length})` } : null,
    { id: 'avis', label: rating.count ? `Avis (${rating.count})` : 'Avis' },
    cats.length || sectors.length ? { id: 'expertises', label: 'Expertises' } : null,
    { id: 'verification', label: 'Vérification' },
    { id: 'faq', label: 'FAQ' },
  ].filter(Boolean) as { id: string; label: string }[]

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: p.name,
      ...(p.website ? { url: p.website } : {}),
      ...(logo ? { logo } : {}),
      ...(p.summary ? { description: p.summary } : {}),
      ...(p.foundedYear ? { foundingDate: String(p.foundedYear) } : {}),
      ...(rating.count && rating.average
        ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(rating.average.toFixed(1)), reviewCount: rating.count, bestRating: 5, worstRating: 1 } }
        : {}),
      ...(p.city || region ? { address: { '@type': 'PostalAddress', addressLocality: p.city ?? undefined, addressRegion: region ?? undefined, addressCountry: 'FR' } } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ]

  return (
    <>
      {!preview && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      {preview && (
        <div className="preview-bar" role="status">
          <div className="wrap">
            <span>
              <Icon name="eye" /> Aperçu de votre fiche{p.status === 'published' ? '' : ' : elle n’est pas encore publiée, les visiteurs ne la voient pas.'}
            </span>
            <span className="preview-bar-actions">
              <Link className="btn btn-secondary btn-sm" href="/espace/fiche">
                Modifier ma fiche
              </Link>
              <Link className="btn btn-secondary btn-sm" href="/espace/realisations">
                Mes réalisations
              </Link>
              <Link className="btn btn-secondary btn-sm" href="/espace">
                Retour à mon espace
              </Link>
            </span>
          </div>
        </div>
      )}

      <div className="page-head rp-head pv-head">
        <div className="wrap">
          <Breadcrumb
            items={[
              { href: '/', label: 'Accueil' },
              { href: '/prestataires-informatiques', label: 'Prestataires informatiques' },
              { label: p.name },
            ]}
          />

          <div className={`pv-cover${banner ? '' : ' is-empty'}`}>
            {banner && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={banner.url} alt={banner.alt} width={banner.width ?? undefined} height={banner.height ?? undefined} fetchPriority="high" />
            )}
          </div>

          <div className="rp-hero pv-hero">
            <div className="bp-logo pv-logo">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt={`Logo ${p.name}`} />
              ) : (
                <span className="pv-initials" aria-hidden="true">
                  {initials(p.name)}
                </span>
              )}
            </div>

            <div className="rp-id">
              <div className="rp-chips">
                {trades.map((t) => (
                  <span key={t} className="chip-cat">
                    {t}
                  </span>
                ))}
                {p.verified && (
                  <span className="chip-verified">
                    <Icon name="shield" /> Entreprise vérifiée
                  </span>
                )}
                {!p.claimed && <span className="prov-unclaimed">Fiche non revendiquée</span>}
                {!p.claimed && !preview && (
                  <Link className="prov-claim-top" href={`/inscription/entreprise?type=prestataire&fiche=${encodeURIComponent(p.name)}`}>
                    C’est votre entreprise ? Gérez votre fiche
                  </Link>
                )}
              </div>
              <h1>{p.name}</h1>
              <p className="rp-maker pv-meta">
                {place && (
                  <span>
                    <Icon name="pin" /> {place}
                  </span>
                )}
                {p.google?.rating != null && (p.google.reviews ?? 0) > 0 && (
                  <GoogleRating rating={p.google.rating} reviews={p.google.reviews ?? 0} checkedAt={p.google.checkedAt} />
                )}
              </p>
              {p.summary && <p className="pv-pitch">{p.summary.length > 220 ? `${p.summary.slice(0, 219).trimEnd()}…` : p.summary}</p>}
              <div className="rp-ctas">
                <a className="btn btn-primary" href="#devis">
                  Recevoir un devis gratuit <Icon name="arrow" />
                </a>
                {p.website && (
                  <a className="btn btn-secondary" href={p.website} target="_blank" rel="noopener nofollow">
                    Visiter le site internet <Icon name="external" />
                  </a>
                )}
              </div>
            </div>

            {/* Colonne de droite : caractéristiques clés, puis la note (affichée même sans avis). */}
            <aside className="pv-side" aria-label="En bref">
              <dl className="pv-keys">
                <div>
                  <dt>Réalisations</dt>
                  <dd>{projects.length}</dd>
                </div>
                {areas.length > 0 && (
                  <div>
                    <dt>Zone</dt>
                    <dd>{areas.length > 2 ? `${areas.length} régions` : areas.join(', ')}</dd>
                  </div>
                )}
                {p.employees && (
                  <div>
                    <dt>Effectif</dt>
                    <dd>{p.employees} pers.</dd>
                  </div>
                )}
                {p.foundedYear && (
                  <div>
                    <dt>Création</dt>
                    <dd>{p.foundedYear}</dd>
                  </div>
                )}
                {langs.length > 0 && (
                  <div>
                    <dt>Langues</dt>
                    <dd className="pv-flags" title={langs.map((l) => l.label).join(', ')}>
                      {langs.map((l) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={l.value} src={`/flags/${l.flag}.svg`} alt={l.label} width={18} height={18} />
                      ))}
                    </dd>
                  </div>
                )}
                {p.interventionDelay ? (
                  <div>
                    <dt>Délai d’intervention</dt>
                    <dd>{p.interventionDelay} (déclaré)</dd>
                  </div>
                ) : null}
              </dl>
              <a className="pv-rating" href="#avis">
                <span className="pv-rating-top">
                  <b>{avg ?? '–'}</b>
                  <small>/5</small>
                  <Stars value={rating.average ?? 0} label={avg ? `${avg} sur 5` : 'Pas encore noté'} />
                </span>
                <span className="pv-rating-sub">
                  {rating.count ? `${rating.count} avis vérifié${rating.count > 1 ? 's' : ''} par Quel Infogérant` : 'Aucun avis pour l’instant'}
                </span>
                <span className="pv-rating-cta">
                  {rating.count ? 'Lire les avis' : 'Donner le premier avis'} <Icon name="arrow" />
                </span>
              </a>
            </aside>
          </div>
        </div>
      </div>

      <nav className="pv-tabs" aria-label="Sections de la fiche">
        <div className="wrap">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.label}
            </a>
          ))}
          <a className="btn btn-primary btn-sm" href="#devis">
            Demander un devis
          </a>
        </div>
      </nav>

      <div className="wrap rp-grid">
        <div className="rp-main">
          <section id="presentation" className="rp-sec">
            <h2 className="h2">Présentation</h2>
            {p.summary ? (
              <PlainText className="rp-lead pv-summary" text={p.summary} />
            ) : (
              <p className="rp-lead">
                {p.name} est {trades.length ? listFr(trades.map((t) => t.toLowerCase())) : 'un prestataire informatique'}
                {place ? `, installé à ${place}` : ''}.
              </p>
            )}
            <dl className="rp-facts">
              {place && (
                <div>
                  <dt>Adresse</dt>
                  <dd>
                    <Icon name="pin" />
                    {place}
                  </dd>
                </div>
              )}
              {areas.length > 0 && (
                <div>
                  <dt>Zone d’intervention</dt>
                  <dd>
                    <Icon name="truck" />
                    {areas.join(', ')}
                  </dd>
                </div>
              )}
              {p.foundedYear && (
                <div>
                  <dt>Création</dt>
                  <dd>
                    <Icon name="calendar" />
                    {p.foundedYear}
                  </dd>
                </div>
              )}
              {p.employees && (
                <div>
                  <dt>Effectif</dt>
                  <dd>
                    <Icon name="users" />
                    {p.employees} personnes
                  </dd>
                </div>
              )}
              {langs.length > 0 && (
                <div>
                  <dt>Langues parlées</dt>
                  <dd>
                    <Icon name="globe" />
                    {langs.map((l) => l.label).join(', ')}
                  </dd>
                </div>
              )}
              {sectors.length > 0 && (
                <div>
                  <dt>Secteurs</dt>
                  <dd>
                    <Icon name="tag" />
                    {sectors.map((s) => s.name).join(', ')}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {projects.length > 0 && (
            <section id="realisations" className="rp-sec">
              <div className="rp-sec-head">
                <h2 className="h2">Réalisations</h2>
              </div>
              <ProjectPortfolio projects={projects} company={p.name} quoteHref="#devis" />
            </section>
          )}

          <section id="avis" className="rp-sec rv-sec">
            <h2 className="h2">Avis clients</h2>
            {rating.count > 0 ? (
              <>
                <p className="rv-summary">
                  <b>{avg}</b> <Stars value={rating.average!} /> {rating.count} avis publié{rating.count > 1 ? 's' : ''} après relecture par l’équipe Quel Infogérant
                </p>
                <ul className="rv-list">
                  {rating.reviews.map((r) => (
                    <li key={r.id} className="rv-item">
                      <Stars value={r.rating} label={`${r.rating} sur 5`} />
                      <h3>{r.title}</h3>
                      <p>{r.body}</p>
                      <p className="rv-meta">
                        <span>
                          {r.authorName}
                          {r.authorCompany ? `, ${r.authorCompany}` : ''}
                        </span>
                        <span>{fmtDate(r.createdAt)}</span>
                        {r.verifiedCustomer && (
                          <span className="rv-verified">
                            <Icon name="check" /> Client vérifié
                          </span>
                        )}
                      </p>
                      {r.reply && (
                        <div className="rv-reply">
                          <b>Réponse de {p.name}</b>
                          {r.reply}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="muted-s">Aucun avis publié pour l’instant. Chaque avis est relu par l’équipe Quel Infogérant avant publication.</p>
            )}
            <ReviewForm providerId={p.id} providerName={p.name} />
          </section>

          {(cats.length > 0 || sectors.length > 0) && (
            <section id="expertises" className="rp-sec">
              <h2 className="h2">Expertises</h2>
              {cats.length > 0 && (
                <div className="pv-exp">
                  <h3>Services</h3>
                  <ul className="chips">
                    {cats.map((c) => (
                      <li key={c.id}>
                        <Link href={categoryHref(c)}>{c.name}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {sectors.length > 0 && (
                <div className="pv-exp">
                  <h3>Secteurs clients</h3>
                  <ul className="tags">
                    {sectors.map((x) => (
                      <li key={x.id}>{x.name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          <section id="verification" className="rp-sec">
            <h2 className="h2">Vérification</h2>
            <dl className="rp-facts">
              <div>
                <dt>Statut de la fiche</dt>
                <dd>
                  <Icon name={p.verified ? 'shield' : 'info'} />
                  {p.verified ? 'Entreprise vérifiée par l’équipe Quel Infogérant' : p.claimed ? 'Fiche gérée par l’entreprise' : 'Fiche établie par Quel Infogérant, non revendiquée'}
                </dd>
              </div>
              {p.siren && (
                <div>
                  <dt>SIREN</dt>
                  <dd>
                    <Icon name="file" />
                    <a href={`https://annuaire-entreprises.data.gouv.fr/entreprise/${p.siren}`} target="_blank" rel="noopener nofollow">
                      {p.siren.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt>Mise à jour</dt>
                <dd>
                  <Icon name="clock" />
                  {fmtDate(p.updatedAt)}
                </dd>
              </div>
            </dl>
            {(p.certifications?.length ?? 0) > 0 && (
              <div className="pv-exp">
                <h3>Certifications et labels</h3>
                <ul className="prov-list">
                  {p.certifications!.map((c) => (
                    <li key={c.id ?? c.label}>
                      <Icon name="award" /> {c.label}
                      {c.url && (
                        <>
                          {' '}
                          ·{' '}
                          <a href={c.url} target="_blank" rel="noopener nofollow">
                            source
                          </a>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(p.sources?.length ?? 0) > 0 && (
              <div className="pv-exp prov-sources">
                <h3>Sources</h3>
                <p className="muted-s">
                  Informations publiques relevées par Quel Infogérant. Elles n’engagent pas l’entreprise{p.claimed ? '' : ', qui n’a pas encore revendiqué sa fiche'}.
                </p>
                <ul>
                  {p.sources!.map((s) => (
                    <li key={s.id ?? s.url}>
                      <a href={s.url} target="_blank" rel="noopener nofollow">
                        {s.label}
                      </a>
                      {s.checkedAt && <span className="muted"> · vérifié le {fmtDate(s.checkedAt)}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section id="faq" className="rp-sec">
            <h2 className="h2">Questions fréquentes</h2>
            <Faq items={faq} />
          </section>
        </div>

        <aside className="rp-side" id="devis" aria-label="Demande de devis">
          <div className="rq-card">
            <div className="rq-head">
              <span className="rq-eyebrow">Devis gratuit</span>
              <h2>Recevez un devis de {p.name}</h2>
            </div>
            <ul className="rq-assure">
              <li>
                <Icon name="check" /> Gratuit et sans engagement
              </li>
              <li>
                <FounderAvatar size={16} /> Un conseiller Quel Infogérant relit votre demande
              </li>
              <li>
                <Icon name="shield" /> 3 prestataires au plus vous répondent
              </li>
            </ul>
            <Link className="btn btn-primary" href={`${QUOTE_URL}?prestataire=${encodeURIComponent(p.slug ?? '')}`}>
              Demander 3 devis <Icon name="arrow" />
            </Link>
          </div>
          {!p.claimed && !preview && (
            <div className="prov-claim">
              <strong>Vous êtes {p.name} ?</strong>
              <p>Revendiquez la fiche pour la corriger et la compléter : services, certifications, zone d’intervention.</p>
              <Link className="link" href={`/inscription/entreprise?type=prestataire&fiche=${encodeURIComponent(p.name)}`}>
                Revendiquer cette fiche <Icon name="arrow" />
              </Link>
            </div>
          )}
        </aside>
      </div>

      {peers.length > 0 && (
        <section className="sec-tight">
          <div className="wrap">
            <h2 className="h2">Autres {main.name.toLowerCase()} en {region}</h2>
            <ul className="dir-grid">
              {peers.map((o) => (
                <li key={o.id}>
                  <ProviderCard provider={o} />
                </li>
              ))}
            </ul>
            <p>
              <Link className="link" href="/prestataires-informatiques">
                Tout l’annuaire <Icon name="arrow" />
              </Link>
            </p>
          </div>
        </section>
      )}

      <FinalCta
        title={`Un projet avec ${p.name} ?`}
        text="Décrivez votre besoin : un conseiller Quel Infogérant vous rappelle et vous propose jusqu’à 3 prestataires adaptés."
      />
    </>
  )
}

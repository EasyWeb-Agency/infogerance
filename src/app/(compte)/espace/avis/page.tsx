import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/Icons'
import { ReplyForm } from '@/components/MarketForms'
import { Stars } from '@/components/ReviewForm'
import { getClient } from '@/lib/catalog'
import { formatDate } from '@/lib/editorial'
import { getCompany, requireUser } from '@/lib/session'
import { SITE_URL } from '@/lib/site-url'

export const metadata: Metadata = { title: 'Avis' }

export default async function ReviewsPage() {
  const user = await requireUser('/espace/avis')
  const company = await getCompany(user)
  if (company?.kind !== 'provider') redirect('/espace')
  const payload = await getClient()
  const { docs } = await payload.find({
    collection: 'reviews',
    where: { and: [{ provider: { equals: company.doc.id } }, { status: { equals: 'published' } }] },
    sort: '-createdAt',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })
  const pending = await payload.count({
    collection: 'reviews',
    where: { and: [{ provider: { equals: company.doc.id } }, { status: { equals: 'pending' } }] },
    overrideAccess: true,
  })
  const avg = docs.length ? docs.reduce((s, r) => s + r.rating, 0) / docs.length : 0
  const link = `${SITE_URL}/prestataire/${company.doc.slug}#avis`

  return (
    <div className="esp-page">
      <header className="esp-head">
        <h1>Avis</h1>
        <p>
          Les avis de vos clients, publiés après relecture par l’équipe Quel Infogérant. Vous ne pouvez ni les modifier ni les masquer, mais vous pouvez
          y répondre publiquement.
        </p>
      </header>

      <section className="esp-card">
        <h2 className="esp-h">Inviter vos clients</h2>
        {company.doc.status === 'published' ? (
          <>
            <p className="muted-s">Envoyez ce lien à vos clients pour qu’ils donnent leur avis sur votre fiche :</p>
            <p className="mk-link">
              <code>{link}</code>
            </p>
          </>
        ) : (
          <p className="notice">
            Votre fiche n’est pas encore publiée : le lien pour recueillir des avis sera actif dès sa mise en ligne, après vérification par l’équipe
            Quel Infogérant. Complétez votre fiche en attendant.
          </p>
        )}
        {pending.totalDocs > 0 && (
          <p className="muted-s">
            {pending.totalDocs} avis en cours de relecture.
          </p>
        )}
      </section>

      {docs.length === 0 ? (
        <section className="esp-card esp-empty">
          <Icon name="star" />
          <h2>Aucun avis publié</h2>
          <p>Les avis publiés s’affichent sur votre fiche, avec votre note moyenne.</p>
        </section>
      ) : (
        <>
          <p className="rv-summary">
            <b>{avg.toFixed(1).replace('.', ',')}</b> <Stars value={avg} /> {docs.length} avis publié{docs.length > 1 ? 's' : ''}
          </p>
          <ul className="rv-list">
            {docs.map((r) => (
              <li key={r.id} className="rv-item esp-card">
                <Stars value={r.rating} label={`${r.rating} sur 5`} />
                <h3>{r.title}</h3>
                <p>{r.body}</p>
                <p className="rv-meta">
                  <span>
                    {r.authorName}
                    {r.authorCompany ? `, ${r.authorCompany}` : ''}
                  </span>
                  <span>{formatDate(r.createdAt)}</span>
                </p>
                {r.reply && (
                  <div className="rv-reply">
                    <b>Votre réponse publiée</b>
                    {r.reply}
                  </div>
                )}
                {r.replyDraft ? (
                  <p className="muted-s">Votre réponse est en cours de relecture.</p>
                ) : (
                  <ReplyForm reviewId={r.id} draft={r.reply} />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

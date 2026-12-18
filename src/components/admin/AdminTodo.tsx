import type { Payload } from 'payload'

/**
 * Tableau de bord de l'admin : ce que l'équipe Quel Infogérant doit traiter, avec un lien vers chaque liste filtrée.
 */
export async function AdminTodo({ payload }: { payload: Payload }) {
  const count = async (collection: 'leads' | 'reviews' | 'users' | 'providers' | 'prospects', where: Record<string, unknown>) =>
    (await payload.count({ collection, where: where as never, overrideAccess: true }).catch(() => ({ totalDocs: 0 }))).totalDocs
  const q = (o: Record<string, unknown>) => {
    const parts: string[] = []
    const walk = (v: unknown, key: string) => {
      if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) walk(x, `${key}[${k}]`)
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${key}[${i}]`))
      else parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`)
    }
    for (const [k, v] of Object.entries(o)) walk(v, k)
    return parts.join('&')
  }

  const rows = [
    { label: 'Demandes nouvelles', hint: 'à qualifier, puis attribuer ou proposer à l’achat', collection: 'leads', where: { status: { equals: 'new' } } },
    { label: 'Demandes à rappeler', hint: 'rappels demandés par les acheteurs', collection: 'leads', where: { status: { equals: 'to_call' } } },
    { label: 'Demandes en bourse', hint: 'proposées à l’achat en ce moment', collection: 'leads', where: { 'marketplace.open': { equals: true } } },
    { label: 'Avis à modérer', hint: 'publier ou refuser', collection: 'reviews', where: { status: { equals: 'pending' } } },
    { label: 'Réponses d’entreprises à relire', hint: 'recopier dans « Réponse publiée »', collection: 'reviews', where: { replyDraft: { exists: true } } },
    { label: 'Fiches revendiquées à valider', hint: 'vérifier l’interlocuteur, puis rattacher la fiche', collection: 'users', where: { 'claim.value': { exists: true } } },
    { label: 'Certifications à vérifier', hint: 'proposées par les entreprises, avec un lien de preuve', collection: 'providers', where: { 'certificationRequests.label': { exists: true } } },
    { label: 'Fiches entreprises en brouillon', hint: 'créées à l’inscription, à vérifier et publier', collection: 'providers', where: { status: { equals: 'draft' } } },
    { label: 'Prospection : réponses à traiter', hint: 'entreprises qui ont répondu à un e-mail', collection: 'prospects', where: { status: { equals: 'replied' } } },
  ] as const

  const counts = await Promise.all(rows.map((r) => count(r.collection, r.where)))

  return (
    <section style={{ margin: '0 0 32px' }}>
      <h2 style={{ fontSize: 20, margin: '0 0 12px' }}>À traiter</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 12 }}>
        {rows.map((r, i) => (
          <a
            key={r.label}
            href={`/admin/collections/${r.collection}?${q({ where: r.where })}`}
            style={{
              display: 'block',
              padding: '14px 16px',
              border: '1px solid var(--theme-elevation-150)',
              borderRadius: 6,
              textDecoration: 'none',
              color: 'inherit',
              background: counts[i] ? 'var(--theme-elevation-50)' : 'transparent',
            }}
          >
            <span style={{ display: 'block', fontSize: 28, fontWeight: 800, lineHeight: 1.1, color: counts[i] ? '#6BB800' : 'inherit' }}>{counts[i]}</span>
            <span style={{ display: 'block', fontWeight: 600, marginTop: 4 }}>{r.label}</span>
            <span style={{ display: 'block', fontSize: 12.5, opacity: 0.7, marginTop: 2 }}>{r.hint}</span>
          </a>
        ))}
      </div>
    </section>
  )
}

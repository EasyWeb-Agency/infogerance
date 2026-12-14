'use server'

import { redirect } from 'next/navigation'
import { getClient } from './catalog'
import { prospectFromToken } from './prospection'

/** « Ne plus recevoir ces e-mails » : l'entreprise passe en « Ne plus contacter », définitivement. */
export async function optOutByToken(token: string) {
  const id = prospectFromToken(token)
  if (!id) return false
  const payload = await getClient()
  const pr = await payload.findByID({ collection: 'prospects', id, depth: 0, overrideAccess: true }).catch(() => null)
  if (!pr) return false
  await payload.update({
    collection: 'prospects',
    id,
    overrideAccess: true,
    data: { status: 'optout', notes: [pr.notes, `Désinscription demandée le ${new Date().toLocaleDateString('fr-FR')}.`].filter(Boolean).join('\n') },
  })
  return true
}

export async function optOutProspect(form: FormData) {
  const ok = await optOutByToken(String(form.get('t') ?? ''))
  redirect(`/prospection/desinscription?etat=${ok ? 'ok' : 'invalide'}`)
}

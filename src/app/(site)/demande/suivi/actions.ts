'use server'

import { redirect } from 'next/navigation'
import type { Lead } from '@/payload-types'
import { leadFromToken } from '@/lib/buyer'
import { getClient } from '@/lib/catalog'
import { providerLines } from '@/lib/email/hooks'
import { sendMail, TEAM_EMAIL } from '@/lib/email/send'
import { teamNotContacted } from '@/lib/email/templates'

/** Réponse de l'acheteur à la relance J+7. « Non » prévient l'équipe une seule fois. */
export async function answerFollowUp(form: FormData) {
  const token = String(form.get('t') ?? '')
  const answer = form.get('r') === 'non' ? 'no' : 'yes'
  const id = leadFromToken(token)
  if (!id) redirect('/demande/suivi?etat=invalide')
  const payload = await getClient()
  const lead = (await payload.findByID({ collection: 'leads', id, depth: 0, overrideAccess: true }).catch(() => null)) as Lead | null
  if (!lead) redirect('/demande/suivi?etat=invalide')
  const first = !lead.followUp?.contacted
  await payload.update({ collection: 'leads', id, overrideAccess: true, context: { skipEmails: true }, data: { followUp: { ...lead.followUp, contacted: answer } } })
  if (answer === 'no' && (first || lead.followUp?.contacted === 'yes')) {
    const ids = (lead.assignments ?? []).map((a) => (typeof a.provider === 'object' ? a.provider?.id : a.provider)).filter((x): x is number => !!x)
    const names = (await providerLines(payload, ids)).map((p) => p.name)
    await sendMail(payload, TEAM_EMAIL, teamNotContacted(lead, names))
  }
  redirect(`/demande/suivi?etat=${answer === 'no' ? 'non' : 'oui'}`)
}

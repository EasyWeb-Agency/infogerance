'use server'

import { redirect } from 'next/navigation'
import { getClient } from './catalog'
import { sendMail } from './email/send'
import { confirmSubscription, subscriberFromToken } from './newsletter'

export type SubscribeState = { ok?: boolean; error?: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * Inscription à la newsletter (double confirmation). Même réponse que l'adresse soit nouvelle ou déjà connue,
 * pour ne rien révéler. E-mail de confirmation renvoyé au plus une fois par heure pour une même adresse.
 */
export async function subscribeNewsletter(_: SubscribeState, form: FormData): Promise<SubscribeState> {
  if (String(form.get('website') ?? '')) return { ok: true } // champ piège : robots
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  if (!EMAIL.test(email) || email.length > 200) return { error: 'Adresse e-mail invalide.' }
  const source = String(form.get('source') ?? 'site').slice(0, 60)
  const payload = await getClient()
  const found = (await payload.find({ collection: 'subscribers', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  if (found?.status === 'confirmed') return { ok: true }
  const recent = found?.confirmMailAt && Date.now() - new Date(found.confirmMailAt).getTime() < 3600_000
  const sub = found
    ? await payload.update({ collection: 'subscribers', id: found.id, overrideAccess: true, data: { status: 'pending', ...(recent ? {} : { confirmMailAt: new Date().toISOString() }) } })
    : await payload.create({ collection: 'subscribers', overrideAccess: true, data: { email, status: 'pending', source, confirmMailAt: new Date().toISOString() } })
  if (!recent) await sendMail(payload, email, confirmSubscription(sub.id))
  return { ok: true }
}

async function setStatus(token: string, kind: 'confirm' | 'unsub') {
  const id = subscriberFromToken(kind, token)
  if (!id) return false
  const payload = await getClient()
  const now = new Date().toISOString()
  const done = await payload
    .update({
      collection: 'subscribers',
      id,
      overrideAccess: true,
      data: kind === 'confirm' ? { status: 'confirmed', confirmedAt: now } : { status: 'unsubscribed', unsubscribedAt: now },
    })
    .catch(() => null)
  return !!done
}

export async function confirmNewsletter(form: FormData) {
  const ok = await setStatus(String(form.get('t') ?? ''), 'confirm')
  redirect(`/newsletter/confirmer?etat=${ok ? 'ok' : 'invalide'}`)
}

export async function unsubscribeNewsletter(form: FormData) {
  const ok = await setStatus(String(form.get('t') ?? ''), 'unsub')
  redirect(`/newsletter/desinscription?etat=${ok ? 'ok' : 'invalide'}`)
}

/** Utilisé par la désinscription en un clic des messageries (en-tête List-Unsubscribe-Post). */
export async function unsubscribeByToken(token: string) {
  return setStatus(token, 'unsub')
}

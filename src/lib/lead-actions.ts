'use server'

import { getClient } from './catalog'

/** Demandes courtes : devis depuis une fiche robot, rappel depuis la pop-up de sortie. */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.trim().slice(0, n) : '')
const digits = (s: string) => s.replace(/\D/g, '').length

export type LeadErrors = Partial<Record<'firstName' | 'lastName' | 'email' | 'phone' | 'message' | 'consent' | 'site', string>>
export type LeadResult = { ok: true } | { ok: false; errors?: LeadErrors; message?: string }

const FAIL = 'La demande n’a pas pu être enregistrée. Réessayez dans un instant.'

export type CallbackInput = {
  phone: string
  site: string
  /** Description du projet déjà saisie dans le tunnel, pour préparer l'appel. */
  brief?: string
  trigger: 'exit_quote' | 'exit_site'
  sourcePage: string
  hp: string
  startedAt: number
}

export async function submitCallback(raw: CallbackInput): Promise<LeadResult> {
  if (raw.hp || !raw.startedAt || Date.now() - raw.startedAt < 2000) return { ok: true }
  const phone = clip(raw.phone, 30)
  const site = clip(raw.site, 200)
  if (digits(phone) < 9) return { ok: false, errors: { phone: 'Indiquez un numéro pour que l’on vous rappelle.' } }
  try {
    const payload = await getClient()
    await payload.create({
      collection: 'leads',
      overrideAccess: true,
      data: {
        type: 'callback',
        status: 'to_call',
        company: site || 'Demande de rappel',
        category: 'Rappel (pop-up de sortie)',
        project: {
          description: clip(raw.brief, 2000)
            ? `Demande de rappel laissée dans le tunnel de devis. Projet saisi : ${clip(raw.brief, 2000)}`
            : 'Demande de rappel laissée avant de quitter la page.',
        },
        contact: { phone, website: site || undefined },
        tracking: {
          sourcePage: clip(raw.sourcePage, 300),
          trigger: raw.trigger === 'exit_quote' ? 'exit_quote' : 'exit_site',
          consent: true,
        },
      },
    })
    return { ok: true }
  } catch (err) {
    console.error('[rappel] enregistrement impossible', err)
    return { ok: false, message: FAIL }
  }
}

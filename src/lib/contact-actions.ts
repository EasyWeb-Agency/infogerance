'use server'

import { getClient } from '@/lib/catalog'
import { CONTACT_SUBJECTS, validateContact, type ContactErrors, type ContactInput } from './contact'

export type ContactResult = { ok: true } | { ok: false; errors?: ContactErrors; message?: string }

const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.trim().slice(0, n) : '')

export async function submitContact(raw: ContactInput): Promise<ContactResult> {
  // Anti-spam : champ piège rempli ou formulaire envoyé en moins de 4 secondes.
  if (raw.website || !raw.startedAt || Date.now() - raw.startedAt < 4000) return { ok: true }

  const d: ContactInput = {
    subject: clip(raw.subject, 20),
    firstName: clip(raw.firstName, 80),
    lastName: clip(raw.lastName, 80),
    company: clip(raw.company, 160),
    email: clip(raw.email, 160).toLowerCase(),
    phone: clip(raw.phone, 30),
    message: clip(raw.message, 3000),
    consent: raw.consent === true,
    sourcePage: clip(raw.sourcePage, 300),
    website: '',
    startedAt: raw.startedAt,
  }
  const errors = validateContact(d)
  if (Object.keys(errors).length) return { ok: false, errors }

  const subject = CONTACT_SUBJECTS.find((s) => s.value === d.subject)!
  try {
    const payload = await getClient()
    await payload.create({
      collection: 'leads',
      overrideAccess: true,
      data: {
        type: subject.leadType,
        status: subject.leadType === 'callback' ? 'to_call' : 'new',
        company: d.company || `${d.firstName} ${d.lastName}`.trim(),
        category: subject.label,
        project: { description: [`Sujet : ${subject.label}`, d.message].filter(Boolean).join('\n\n') },
        contact: { firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone, company: d.company },
        tracking: { sourcePage: d.sourcePage || '/contact', trigger: 'form', consent: true },
      },
    })
    return { ok: true }
  } catch (err) {
    console.error('[contact] enregistrement impossible', err)
    return { ok: false, message: 'Le message n’a pas pu être enregistré. Réessayez dans un instant.' }
  }
}

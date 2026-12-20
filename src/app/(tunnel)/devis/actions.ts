'use server'

import { leadToken } from '@/lib/buyer'
import { getClient } from '@/lib/catalog'
import { getSessionUser } from '@/lib/session'
import { BUDGET, DESCRIPTION_MAX, NEEDS, SITUATION, TIMELINE, WORKSTATIONS, labelOf, splitName, validateQuote, type QuoteErrors, type QuoteInput, TOPICS } from '@/lib/quote'

/** `token` : sans compte, permet de rattacher la demande au compte créé juste après (même navigateur). */
export type QuoteResult = { ok: true; reference: string; token?: string; linked?: boolean } | { ok: false; errors?: QuoteErrors; message?: string }

const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.trim().slice(0, n) : '')
const inList = (list: readonly { value: string }[], v: string) => (list.some((o) => o.value === v) ? v : '')

export async function submitQuote(raw: QuoteInput): Promise<QuoteResult> {
  // Anti-spam : champ piège rempli ou formulaire envoyé en moins de 5 secondes.
  if (raw.website || !raw.startedAt || Date.now() - raw.startedAt < 5000) return { ok: true, reference: 'QI-OK' }

  // Le type de besoin décide du service enregistré (jamais une valeur libre du navigateur).
  const topic = TOPICS.find((t) => t.value === clip(raw.topic, 30))
  const d: QuoteInput = {
    topic: topic?.value ?? '',
    service: topic?.service ?? '',
    otherService: clip(raw.otherService, 120),
    postcode: clip(raw.postcode, 5),
    workstations: inList(WORKSTATIONS, clip(raw.workstations, 10)),
    needs: [
      ...new Set([
        ...(topic?.need ? [topic.need] : []),
        ...(Array.isArray(raw.needs) ? raw.needs.map((n) => clip(n, 20)).filter((n) => NEEDS.some((x) => x.value === n)) : []),
      ]),
    ].slice(0, 6),
    situation: inList(SITUATION, clip(raw.situation, 20)),
    timeline: inList(TIMELINE, clip(raw.timeline, 20)),
    budget: inList(BUDGET, clip(raw.budget, 20)),
    description: clip(raw.description, DESCRIPTION_MAX),
    firstName: clip(raw.firstName, 80),
    lastName: clip(raw.lastName, 80),
    company: clip(raw.company, 160),
    siren: clip(raw.siren, 14).replace(/\s/g, ''),
    email: clip(raw.email, 160).toLowerCase(),
    phone: clip(raw.phone, 30),
    consent: raw.consent === true,
    provider: clip(raw.provider, 120),
    sourcePage: clip(raw.sourcePage, 300),
    website: '',
    startedAt: raw.startedAt,
  }

  // Connecté : nom et adresse viennent du compte (jamais du formulaire), téléphone et entreprise aussi s'ils sont absents.
  const session = await getSessionUser()
  if (session) {
    const n = splitName(session.name, session.email)
    d.firstName = n.firstName
    d.lastName = n.lastName
    d.email = session.email.toLowerCase()
    d.phone = d.phone || session.phone || ''
    d.company = d.company || session.companyName || ''
  }

  const errors = validateQuote(d)
  if (session) for (const k of ['firstName', 'lastName', 'email'] as const) delete errors[k]
  if (Object.keys(errors).length) return { ok: false, errors }

  try {
    const payload = await getClient()
    const category =
      d.service && d.service !== 'autre'
        ? ((await payload.find({ collection: 'categories', where: { slug: { equals: d.service } }, depth: 0, limit: 1 })).docs[0] ?? null)
        : null
    const provider = d.provider
      ? ((await payload.find({ collection: 'providers', where: { slug: { equals: d.provider }, status: { equals: 'published' } }, depth: 0, limit: 1 })).docs[0] ?? null)
      : null

    const buyer = session?.role === 'buyer' ? session.id : undefined
    const label = topic && topic.value !== 'autre' ? topic.label : d.otherService || category?.name || 'Besoin informatique'
    const lead = await payload.create({
      collection: 'leads',
      overrideAccess: true,
      data: {
        buyer,
        type: 'quote',
        status: 'new',
        company: d.company,
        category: `${label} · ${labelOf(WORKSTATIONS, d.workstations)} postes`,
        project: {
          description: [`Besoin : ${label}`, d.description, provider ? `Demande envoyée depuis la fiche de ${provider.name}.` : ''].filter(Boolean).join('\n\n'),
          category: category?.id,
          otherCategory: d.service === 'autre' ? d.otherService : undefined,
          workstations: (d.workstations || undefined) as never,
          situation: (d.situation || undefined) as never,
          budget: (d.budget || undefined) as never,
          timeline: (d.timeline || undefined) as never,
          needs: d.needs as never,
          postcode: d.postcode,
        },
        contact: {
          firstName: d.firstName,
          lastName: d.lastName,
          email: d.email,
          phone: d.phone,
          company: d.company,
          siren: d.siren || undefined,
        },
        tracking: {
          sourcePage: d.sourcePage,
          trigger: provider ? 'profile' : 'form',
          consent: true,
        },
      },
    })
    // Compte entreprise : demande rattachée. Autre compte connecté (prestataire, équipe) : pas d'invitation à créer un compte.
    return { ok: true, reference: lead.reference ?? '', ...(buyer ? { linked: true } : session ? {} : { token: leadToken(lead.id) }) }
  } catch (err) {
    console.error('[devis] enregistrement impossible', err)
    return { ok: false, message: 'La demande n’a pas pu être enregistrée. Réessayez dans un instant.' }
  }
}

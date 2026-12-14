import type { Payload } from 'payload'

/**
 * Grille validée par Alexis le 02/12/2026 : 1 crédit = 1 € HT, crédits offerts sur les gros packs,
 * prix des demandes en crédits selon le budget annoncé. Appliquée une seule fois : seulement si l'ancienne
 * grille (crédit à plus de 1,5 €) est encore en place. Ensuite, l'admin fait foi.
 */
export async function applyBillingGrid(payload: Payload) {
  const billing = await payload.findGlobal({ slug: 'billing', depth: 0 })
  const packs = billing.packs ?? []
  const old = packs.some((p) => p.credits > 0 && p.priceHt / p.credits >= 1.5)
  if (packs.length && !old) return
  await payload.updateGlobal({
    slug: 'billing',
    data: {
      packs: [
        { credits: 200, priceHt: 200, firstPurchaseOnly: false },
        { credits: 525, priceHt: 500, note: '+5 % offerts' },
        { credits: 1100, priceHt: 1000, note: '+10 % offerts' },
        { credits: 2875, priceHt: 2500, note: '+15 % offerts' },
      ],
      leadCreditsByBudget: { s1_5: 30, s6_20: 60, s21_50: 90, s51_200: 140, s200p: 200, unknown: 60 },
      defaultLeadCredits: 60,
    } as never,
  })
  payload.logger.info('[tarifs] grille 1 crédit = 1 € appliquée')
}

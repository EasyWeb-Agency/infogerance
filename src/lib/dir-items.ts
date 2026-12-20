import type { DirItem } from '@/components/DirectoryList'
import { logoUrl, rel, type Category, type Provider } from './catalog'
import { deptOf } from './cities'
import { tradeLabel } from './providers'
import { providerHref } from './urls'

/**
 * Données légères de la liste filtrable. Pertinence : note Google pondérée par le nombre d'avis, fiche vérifiée
 * ou revendiquée, étendue des services, informations complètes (site, téléphone, présentation). Jamais liée à un abonnement.
 */
export function toDirItems(list: Provider[]): DirItem[] {
  return list.map((p) => {
    const cats = (p.categories ?? []).map((c) => rel<Category>(c)).filter(Boolean) as Category[]
    // Moyenne bayésienne : peu d'avis = proche de 4,3.
    const rating = p.google?.rating ?? null
    const reviews = p.google?.reviews ?? 0
    const weighted = rating != null && reviews > 0 ? (rating * reviews + 4.3 * 10) / (reviews + 10) : 0
    const score =
      (p.verified ? 100 : 0) +
      (p.claimed ? 50 : 0) +
      weighted * 10 +
      Math.log10(reviews + 1) * 4 +
      Math.min(cats.length, 6) * 2 +
      (p.website ? 3 : 0) +
      (p.phone ? 2 : 0) +
      ((p.summary ?? '').length >= 120 ? 5 : 0)
    return {
      id: String(p.id),
      // Certains noms importés commencent par un emoji : on ne garde que le texte à l'affichage.
      name: p.name.replace(/^[^\p{L}\p{N}]+/u, '').trim() || p.name,
      slug: p.slug ?? '',
      href: providerHref(p),
      city: p.city ?? '',
      postcode: p.postcode ?? '',
      dept: deptOf(p.postcode) ?? '',
      logo: logoUrl(p),
      verified: Boolean(p.verified),
      trades: (p.types ?? []).map(tradeLabel).join(' · '),
      tags: cats.map((c) => c.name),
      cats: cats.map((c) => String(c.id)),
      rating,
      reviews,
      score,
    }
  })
}

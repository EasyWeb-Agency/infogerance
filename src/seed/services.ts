/**
 * Services et sous-services (collection `categories`), d'après l'onglet « Arborescence (infogérance) » (P1).
 * Titres H1 repris de l'arborescence. `inherit` : page cible qui reprend la liste du service parent.
 */
export type ServiceSeed = { slug: string; name: string; parent?: string; h1: string; title?: string; inherit?: boolean }

export const SERVICES: ServiceSeed[] = [
  { slug: 'infogerance', name: 'Infogérance', h1: 'Infogérance informatique : comparez les prestataires pour votre entreprise', title: 'Infogérance informatique : comparatif des prestataires {année}' },
  { slug: 'maintenance-informatique', name: 'Maintenance informatique', h1: 'Maintenance informatique : trouvez le bon prestataire', title: 'Maintenance informatique : comparatif des prestataires {année}' },
  { slug: 'cybersecurite', name: 'Cybersécurité', h1: 'Entreprises de cybersécurité : comparez les prestataires', title: 'Entreprises de cybersécurité : comparatif {année}' },
  { slug: 'prestataires-informatiques', name: 'Prestataires informatiques', h1: 'Annuaire des prestataires informatiques pour entreprises', title: 'Prestataires informatiques : annuaire et comparatif {année}' },

  { slug: 'serveurs-hebergement', parent: 'infogerance', name: 'Infogérance de serveurs et hébergement', h1: 'Infogérance de serveurs et hébergement infogéré' },
  { slug: 'parc-informatique', parent: 'infogerance', name: 'Infogérance de parc informatique', h1: 'Infogérance de parc informatique', inherit: true },
  { slug: 'cloud', parent: 'infogerance', name: 'Infogérance cloud', h1: 'Infogérance cloud : comparez les prestataires' },
  { slug: 'reseau', parent: 'infogerance', name: 'Infogérance réseau', h1: 'Infogérance réseau' },
  { slug: 'applicative-devops', parent: 'infogerance', name: 'Infogérance applicative et DevOps', h1: 'Infogérance applicative et DevOps' },
  { slug: 'pme', parent: 'infogerance', name: 'Infogérance pour PME', h1: 'Infogérance pour PME : comparatif des prestataires', inherit: true },
  { slug: 'tpe', parent: 'infogerance', name: 'Infogérance pour TPE', h1: 'Infogérance pour TPE', inherit: true },
  { slug: 'cabinets-comptables', parent: 'infogerance', name: 'Infogérance pour cabinets comptables', h1: 'Infogérance pour cabinets comptables' },
  { slug: 'avocats', parent: 'infogerance', name: 'Infogérance pour cabinets d’avocats', h1: 'Infogérance pour cabinets d’avocats' },
  { slug: 'collectivites', parent: 'infogerance', name: 'Infogérance pour collectivités', h1: 'Infogérance pour collectivités et mairies' },
  { slug: 'sante', parent: 'infogerance', name: 'Infogérance santé', h1: 'Infogérance santé (HDS)' },

  { slug: 'contrat', parent: 'maintenance-informatique', name: 'Contrat de maintenance informatique', h1: 'Contrat de maintenance informatique : guide et prestataires', inherit: true },
  { slug: 'pme', parent: 'maintenance-informatique', name: 'Maintenance informatique pour PME', h1: 'Maintenance informatique pour PME', inherit: true },
  { slug: 'tpe', parent: 'maintenance-informatique', name: 'Maintenance informatique pour TPE', h1: 'Maintenance informatique pour TPE', inherit: true },

  { slug: 'pentest', parent: 'cybersecurite', name: 'Pentest', h1: 'Pentest : comparez les entreprises de test d’intrusion' },
  { slug: 'audit', parent: 'cybersecurite', name: 'Audit de cybersécurité', h1: 'Audit de cybersécurité : trouvez le bon prestataire' },
  { slug: 'sensibilisation', parent: 'cybersecurite', name: 'Sensibilisation à la cybersécurité', h1: 'Sensibilisation à la cybersécurité en entreprise' },
  { slug: 'pme', parent: 'cybersecurite', name: 'Cybersécurité pour PME', h1: 'Cybersécurité pour PME', inherit: true },
  { slug: 'avocats', parent: 'cybersecurite', name: 'Cybersécurité pour avocats et notaires', h1: 'Cybersécurité pour avocats et notaires' },

  { slug: 'pme', parent: 'prestataires-informatiques', name: 'Prestataire informatique pour PME', h1: 'Prestataire informatique pour PME', inherit: true },
]

/** Secteurs clients (fiches prestataires, demandes). */
export const SECTORS = [
  { slug: 'sante', name: 'Santé' },
  { slug: 'collectivites', name: 'Collectivités' },
  { slug: 'cabinets-comptables', name: 'Cabinets comptables, avocats, notaires' },
  { slug: 'industrie', name: 'Industrie' },
  { slug: 'commerces', name: 'Commerces' },
  { slug: 'associations', name: 'Associations' },
]

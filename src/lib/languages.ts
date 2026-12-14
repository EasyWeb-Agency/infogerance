/** Langues parlées par une entreprise (fiche, espace pro). `flag` : code du drapeau dans /public/flags (flag-icons, MIT). */
export const LANGUAGES = [
  { value: 'fr', label: 'Français', flag: 'fr' },
  { value: 'en', label: 'Anglais', flag: 'gb' },
  { value: 'es', label: 'Espagnol', flag: 'es' },
  { value: 'de', label: 'Allemand', flag: 'de' },
  { value: 'it', label: 'Italien', flag: 'it' },
  { value: 'nl', label: 'Néerlandais', flag: 'nl' },
  { value: 'pt', label: 'Portugais', flag: 'pt' },
  { value: 'ar', label: 'Arabe', flag: 'sa' },
  { value: 'zh', label: 'Chinois', flag: 'cn' },
  { value: 'ja', label: 'Japonais', flag: 'jp' },
  { value: 'ru', label: 'Russe', flag: 'ru' },
] as const

export const languageLabels = (values?: string[] | null) =>
  (values ?? []).map((v) => LANGUAGES.find((l) => l.value === v)).filter((l): l is (typeof LANGUAGES)[number] => !!l)

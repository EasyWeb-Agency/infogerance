import type { MetadataRoute } from 'next'

/** Icône et nom quand le site est ajouté à l'écran d'accueil d'un téléphone. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Quel Infogérant – Comparez les prestataires informatiques',
    short_name: 'Quel Infogérant',
    start_url: '/',
    display: 'browser',
    background_color: '#FFFFFF',
    theme_color: '#111111',
    icons: [
      { src: '/icon.png', sizes: '512x512', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  }
}

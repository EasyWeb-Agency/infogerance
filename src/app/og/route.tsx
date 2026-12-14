import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * Image de partage (WhatsApp, LinkedIn, Slack…) 1200 × 630, générée pour chaque page.
 * Paramètres : t = titre, k = surtitre, i = photo (chemin du site ou Vercel Blob uniquement).
 */
export const runtime = 'nodejs'

const FONTS = path.join(process.cwd(), 'src/assets/fonts')
const fonts = Promise.all([
  readFile(path.join(FONTS, 'manrope-latin-800-normal.woff')),
  readFile(path.join(FONTS, 'inter-latin-500-normal.woff')),
  readFile(path.join(FONTS, 'inter-latin-600-normal.woff')),
])

/** N'accepte que nos propres images : pas de récupération d'URL arbitraire. */
function safeImage(raw: string | null, origin: string) {
  if (!raw) return null
  if (raw.startsWith('/') && !raw.startsWith('//')) return new URL(raw, origin).toString()
  try {
    const u = new URL(raw)
    if (u.origin === origin) return u.toString()
    if (u.protocol === 'https:' && (u.hostname.endsWith('.public.blob.vercel-storage.com') || u.hostname === 'www.quelinfogerant.fr')) return u.toString()
  } catch {}
  return null
}

/** Télécharge la photo nous-mêmes (adresses déjà filtrées) et la passe en data URI au générateur. */
async function asDataUri(src: string) {
  try {
    const res = await fetch(src, { signal: AbortSignal.timeout(5000) })
    const type = res.headers.get('content-type') ?? ''
    if (!res.ok || !/^image\/(jpeg|png|webp)/.test(type)) return null
    return `data:${type.split(';')[0]};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`
  } catch {
    return null
  }
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

export async function GET(req: Request) {
  const url = new URL(req.url)
  const title = clip(url.searchParams.get('t') || 'Trouvez le bon expert en infogérance et cybersécurité.', 90)
  const kicker = clip(url.searchParams.get('k') || '', 40)
  const src = safeImage(url.searchParams.get('i'), url.origin)
  const image = src ? await asDataUri(src) : null
  const [manrope, inter500, inter600] = await fonts
  const contain = url.searchParams.get('f') === 'contain'
  const size = title.length > 60 ? 54 : title.length > 36 ? 62 : 72

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#F4F5F7', fontFamily: 'Inter' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 56px 56px 72px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', fontFamily: 'Manrope', fontSize: 46, color: '#111418', letterSpacing: -1 }}>
            Quel Infogérant<span style={{ color: '#2F6FEB' }}>.</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {kicker && (
              <div style={{ display: 'flex' }}>
                <div style={{ background: '#FFF1E6', color: '#C24E0C', fontSize: 20, fontWeight: 600, padding: '8px 14px', borderRadius: 6, textTransform: 'uppercase', letterSpacing: 1.5 }}>
                  {kicker}
                </div>
              </div>
            )}
            <div style={{ fontFamily: 'Manrope', fontSize: size, lineHeight: 1.08, color: '#111418', letterSpacing: -1.5 }}>{title}</div>
          </div>
          <div style={{ display: 'flex', fontSize: 20, color: '#6B7280', fontWeight: 500 }}>Comparateur de prestataires informatiques · quelinfogerant.fr</div>
        </div>
        <div style={{ width: 440, display: 'flex', padding: '40px 40px 40px 0' }}>
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" width={400} height={550} style={{ width: 400, height: 550, objectFit: contain ? 'contain' : 'cover', borderRadius: 10, background: '#FFFFFF', padding: contain ? 24 : 0 }} />
          ) : (
            <div style={{ width: 400, height: 550, borderRadius: 10, display: 'flex', background: 'linear-gradient(135deg, #EAF1FE 0%, #2F6FEB 100%)' }} />
          )}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Manrope', data: manrope, weight: 800, style: 'normal' },
        { name: 'Inter', data: inter500, weight: 500, style: 'normal' },
        { name: 'Inter', data: inter600, weight: 600, style: 'normal' },
      ],
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400' },
    },
  )
}

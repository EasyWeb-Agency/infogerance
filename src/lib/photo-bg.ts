import sharp from 'sharp'

/**
 * Photos de robots sur fond uni coloré (ex. bleu marine) : le fond est remplacé par du blanc, pour que toutes
 * les cartes aient le même fond. Principe : couleur du fond lue sur le bord de l'image ; si le bord est uni,
 * remplissage depuis les bords des pixels proches de cette couleur, avec un dégradé sur les contours
 * (le mélange fond/robot est « démélangé » vers le blanc, sans liseré sombre).
 * Photo de mise en situation (bord non uni) ou déjà sur fond blanc : image inchangée.
 */
export type BgResult = { data: Buffer; mimetype: string; changed: boolean; reason: string; background?: string }

const LOW = 22 // en dessous : fond pur
const HIGH = 70 // au-dessus : robot
const BAND = 3 // largeur (px) de la bande de contour traitée hors de la zone de fond

export async function whitenBackground(input: Buffer): Promise<BgResult> {
  const img = sharp(input, { failOn: 'none' }).rotate()
  const meta = await img.metadata()
  const { data, info } = await img.flatten({ background: '#ffffff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const W = info.width
  const H = info.height
  const px = (i: number) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]

  // 1. Couleur du bord (médiane par canal sur un anneau de 2 px)
  const ring: number[] = []
  for (let x = 0; x < W; x++) for (const y of [0, 1, H - 2, H - 1]) ring.push(y * W + x)
  for (let y = 2; y < H - 2; y++) for (const x of [0, 1, W - 2, W - 1]) ring.push(y * W + x)
  const med = (k: number) => {
    const v = ring.map((i) => data[i * 3 + k]).sort((a, b) => a - b)
    return v[v.length >> 1]
  }
  const B = [med(0), med(1), med(2)]
  const hex = `#${B.map((v) => v.toString(16).padStart(2, '0')).join('')}`
  const dist = (c: number[]) => Math.sqrt((c[0] - B[0]) ** 2 + (c[1] - B[1]) ** 2 + (c[2] - B[2]) ** 2)
  const uniform = ring.filter((i) => dist(px(i)) < 30).length / ring.length
  if (Math.min(...B) >= 238) return { data: input, mimetype: `image/${meta.format}`, changed: false, reason: 'déjà sur fond blanc', background: hex }
  if (uniform < 0.7) return { data: input, mimetype: `image/${meta.format}`, changed: false, reason: 'photo de mise en situation', background: hex }

  // 2. Zone de fond reliée aux bords
  const bg = new Uint8Array(W * H)
  const queue = new Int32Array(W * H)
  let qh = 0
  let qt = 0
  for (const i of ring) if (!bg[i] && dist(px(i)) < HIGH) ((bg[i] = 1), (queue[qt++] = i))
  while (qh < qt) {
    const i = queue[qh++]
    const x = i % W
    const y = (i / W) | 0
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
      if (j >= 0 && !bg[j] && dist(px(j)) < HIGH) ((bg[j] = 1), (queue[qt++] = j))
    }
  }
  // Bande de contour autour de la zone de fond
  const near = new Uint8Array(bg)
  for (let k = 0; k < BAND; k++) {
    const prev = new Uint8Array(near)
    for (let i = 0; i < W * H; i++) {
      if (prev[i]) continue
      const x = i % W
      if ((x > 0 && prev[i - 1]) || (x < W - 1 && prev[i + 1]) || (i >= W && prev[i - W]) || (i < W * (H - 1) && prev[i + W])) near[i] = 2
    }
  }

  // Robot trop proche du fond (ex. robot sombre sur fond sombre) : détourage peu fiable, image gardée telle quelle
  // (la carte prend alors la couleur du fond autour de l'image).
  let ambiguous = 0
  let solid = 0
  for (let i = 0; i < W * H; i++) {
    if (bg[i]) {
      if (dist(px(i)) > LOW + 12) ambiguous++
    } else solid++
  }
  if (ambiguous > solid * 0.12)
    return { data: input, mimetype: `image/${meta.format}`, changed: false, reason: 'robot trop proche de la couleur du fond', background: hex }

  // 3. Démélange vers le blanc : c' = c + (1 − a)·(255 − B), a = part du robot dans le pixel
  const out = Buffer.from(data)
  for (let i = 0; i < W * H; i++) {
    if (!near[i]) continue
    const c = px(i)
    const d = dist(c)
    const a = bg[i] ? Math.min(1, Math.max(0, (d - LOW) / (HIGH - LOW))) : Math.min(1, Math.max(0, (d - LOW) / (HIGH * 2.2 - LOW)))
    for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.max(0, Math.min(255, Math.round(c[k] + (1 - a) * (255 - B[k]))))
  }
  const png = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 88 }).toBuffer()
  return { data: png, mimetype: 'image/webp', changed: true, reason: 'fond uni remplacé par du blanc', background: hex }
}

/** Recadre au plus près du robot (marges blanches retirées), puis remet une marge blanche régulière de 6 %. */
export async function tightCrop(input: Buffer): Promise<Buffer> {
  const flat = await sharp(input, { failOn: 'none' }).rotate().flatten({ background: '#ffffff' }).toBuffer()
  try {
    const { data, info } = await sharp(flat).trim({ background: '#ffffff', threshold: 18 }).toBuffer({ resolveWithObject: true })
    const pad = Math.round(Math.max(info.width, info.height) * 0.06)
    return await sharp(data).extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#ffffff' }).webp({ quality: 88 }).toBuffer()
  } catch {
    return await sharp(flat).webp({ quality: 88 }).toBuffer()
  }
}

export type PreparedPhoto = { data: Buffer; mimetype: string; changed: boolean; cover: string | null; reason: string }

/**
 * Traitement d'une photo de robot (version 2, 01/12/2026) :
 * - fond blanc ou fond uni détourable → fond blanc, recadrée au plus près du robot ;
 * - photo de mise en situation ou robot de la couleur du fond → image gardée, affichée recadrée plein cadre
 *   (`cover` = couleur du bord, utilisée comme fond pendant le chargement), donc jamais de bords blancs.
 */
export async function preparePhoto(input: Buffer): Promise<PreparedPhoto> {
  const r = await whitenBackground(input)
  if (!r.changed && r.reason !== 'déjà sur fond blanc') {
    return { data: input, mimetype: r.mimetype, changed: false, cover: r.background ?? '#f4f5f6', reason: r.reason }
  }
  const data = await tightCrop(r.changed ? r.data : input)
  return { data, mimetype: 'image/webp', changed: true, cover: null, reason: r.changed ? r.reason : 'fond blanc, recadrée' }
}

import { SITE_URL } from '../site-url'
import { LEGAL } from '../legal'

/**
 * Gabarit des e-mails Quel Infogérant (charte v1.0) : tableaux et styles en ligne, compatibles Gmail, Outlook et mobiles.
 * Contenu : utiliser les petits blocs ci-dessous (p, h, btn, box, list, code). Tout texte venant d'un utilisateur passe par esc().
 */

const INK = '#111111'
const TEXT = '#262626'
const MUTE = '#6b7280'
const SOFT = '#f4f5f6'
const LINE = '#e7e9eb'
const GREEN = '#2F6FEB'
const FONT = "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif"
const TITLE = "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif"

export const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** Lien absolu vers le site. */
export const url = (path: string) => (path.startsWith('http') ? path : `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`)

export const h = (t: string) =>
  `<h1 style="margin:0 0 16px;font:800 24px/1.25 ${TITLE};color:${INK};letter-spacing:-0.01em">${t}</h1>`

export const p = (t: string) => `<p style="margin:0 0 14px;font:15px/1.6 ${FONT};color:${TEXT}">${t}</p>`

export const hello = (firstName?: string | null) => p(firstName ? `Bonjour ${esc(firstName)},` : 'Bonjour,')

export const btn = (label: string, href: string, secondary = false) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px"><tr><td style="border-radius:7px;background:${secondary ? '#ffffff' : GREEN};${secondary ? `border:1px solid ${INK};` : ''}"><a href="${esc(url(href))}" style="display:inline-block;padding:12px 20px;font:600 15px/1.2 ${FONT};color:${INK};text-decoration:none;border-radius:7px">${label}</a></td></tr></table>`

/** Deux boutons côte à côte (ex. Oui / Non). */
export const btns = (a: [string, string], b: [string, string]) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px"><tr><td style="border-radius:7px;background:${GREEN}"><a href="${esc(url(a[1]))}" style="display:inline-block;padding:12px 20px;font:600 15px/1.2 ${FONT};color:${INK};text-decoration:none">${a[0]}</a></td><td style="width:10px"></td><td style="border-radius:7px;border:1px solid ${INK}"><a href="${esc(url(b[1]))}" style="display:inline-block;padding:11px 18px;font:600 15px/1.2 ${FONT};color:${INK};text-decoration:none">${b[0]}</a></td></tr></table>`

/** Encadré gris : lignes « libellé / valeur » (valeurs déjà échappées par l'appelant). */
export const box = (rows: [string, string | null | undefined][]) => {
  const r = rows.filter(([, v]) => v)
  if (!r.length) return ''
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;background:${SOFT};border-radius:6px"><tr><td style="padding:12px 16px">${r
    .map(
      ([k, v]) =>
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td valign="top" style="width:130px;padding:3px 10px 3px 0;font:14px/1.5 ${FONT};color:${MUTE}">${k}</td><td valign="top" style="padding:3px 0;font:14px/1.5 ${FONT};color:${TEXT}">${v}</td></tr></table>`,
    )
    .join('')}</td></tr></table>`
}

/** Encadré gris de texte libre (déjà échappé). */
export const note = (html: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;background:${SOFT};border-radius:6px"><tr><td style="padding:14px 16px;font:14px/1.6 ${FONT};color:${TEXT}">${html}</td></tr></table>`

export const list = (items: string[], ordered = false) => {
  const tag = ordered ? 'ol' : 'ul'
  return `<${tag} style="margin:0 0 16px;padding-left:22px;font:15px/1.6 ${FONT};color:${TEXT}">${items.map((i) => `<li style="margin:0 0 4px">${i}</li>`).join('')}</${tag}>`
}

export const code = (c: string) =>
  `<p style="margin:0 0 16px;padding:14px;background:${SOFT};border-radius:6px;text-align:center;font:800 34px/1 ${TITLE};letter-spacing:8px;color:${INK}">${esc(c)}</p>`

export const sig = () => `<p style="margin:8px 0 0;font:14px/1.6 ${FONT};color:${MUTE}">L’équipe Quel Infogérant</p>`

export type Layout = {
  /** Texte d'aperçu affiché par la messagerie après l'objet. */
  preheader?: string
  body: string
  /** Lien de désinscription (e-mails non indispensables : récapitulatifs, rappels). */
  unsubscribe?: string
}

export function layout({ preheader = '', body, unsubscribe }: Layout) {
  const foot = [
    'Quel Infogérant · quelinfogerant.fr — comparateur indépendant de prestataires informatiques.',
    `${esc(LEGAL.name)} ${esc(LEGAL.form)}, ${esc(LEGAL.address)}.`,
    [
      unsubscribe ? `<a href="${esc(url(unsubscribe))}" style="color:${MUTE}">Ne plus recevoir ces e-mails</a>` : '',
      `<a href="${esc(url('/confidentialite'))}" style="color:${MUTE}">Confidentialité</a>`,
    ]
      .filter(Boolean)
      .join(' · '),
  ].join('<br>')
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Quel Infogérant</title></head>
<body style="margin:0;padding:0;background:${LINE}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${LINE}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:6px">
<tr><td style="padding:20px 32px;border-bottom:1px solid ${LINE}"><a href="${esc(SITE_URL)}" style="font:800 22px/1 ${TITLE};color:${INK};text-decoration:none;letter-spacing:-0.02em">Quel Infogérant<span style="color:${GREEN}">.</span></a></td></tr>
<tr><td style="padding:28px 32px 20px">${body}</td></tr>
<tr><td style="padding:18px 32px;background:${SOFT};border-radius:0 0 6px 6px;font:12px/1.5 ${FONT};color:${MUTE}">${foot}</td></tr>
</table></td></tr></table></body></html>`
}

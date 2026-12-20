'use server'

import { CONTACT_EMAIL } from '@/lib/contact'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getClient } from '@/lib/catalog'
import { slugify } from '@/lib/fields'
import { EMPLOYEES, PROVIDER_TYPES } from '@/lib/company'
import { FRENCH_REGIONS } from '@/lib/fields'
import { clearAuthCookie, getCompany, getSessionUser, isStaffUser, safeNext, setAuthCookie } from '@/lib/session'
import { CODE_MAX_ATTEMPTS, CODE_RESEND_MS, CODE_TTL_MS, hashCode, newCode, openSession, sameHash } from '@/lib/passwordless'
import { MIN_PASSWORD, normalizeUrl, validateSignup, type SignupErrors, type SignupInput, type SignupKind } from '@/lib/signup'
import { leadFromToken, linkLeadsByEmail } from '@/lib/buyer'
import { loginCode as loginCodeMail } from '@/lib/email/templates'
import { placeOf } from '@/lib/billing'
import { LANGUAGES } from '@/lib/languages'

const REGION_VALUES = FRENCH_REGIONS.map((r) => r.value)
const clip = (v: unknown, n = 200) => (typeof v === 'string' ? v.trim().slice(0, n) : '')
const collectionOf = (_k: SignupKind) => 'providers' as const

/* ---------- Inscription ---------- */

export type ExistingCompany = { id: number; name: string; city?: string | null; claimed: boolean }

/** Fiche déjà présente sous ce nom ? (proposée à la revendication plutôt qu'en doublon) */
export async function findExistingCompany(kind: SignupKind, name: string): Promise<ExistingCompany | null> {
  const slug = slugify(clip(name, 120))
  if (slug.length < 2) return null
  const payload = await getClient()
  const res = await payload.find({
    collection: collectionOf(kind),
    where: { slug: { equals: slug } },
    depth: 0,
    limit: 1,
    overrideAccess: true,
  })
  const doc = res.docs[0] as { id: number; name: string; city?: string | null; claimed?: boolean | null } | undefined
  return doc ? { id: doc.id, name: doc.name, city: doc.city, claimed: !!doc.claimed } : null
}

/** Étape « Rechercher » : fiches publiées dont le nom contient la saisie (3 caractères au moins). */
export async function searchCompanies(kind: SignupKind, q: string): Promise<ExistingCompany[]> {
  const term = clip(q, 80)
  if (term.length < 3 || kind !== 'provider') return []
  const payload = await getClient()
  const res = await payload.find({
    collection: collectionOf(kind),
    where: { and: [{ name: { like: term } }, { status: { equals: 'published' } }] },
    depth: 0,
    limit: 8,
    sort: 'name',
    overrideAccess: true,
  })
  return (res.docs as { id: number; name: string; city?: string | null; claimed?: boolean | null }[]).map((d) => ({
    id: d.id,
    name: d.name,
    city: d.city,
    claimed: !!d.claimed,
  }))
}

export type SignupResult = { ok: true } | { ok: false; errors: SignupErrors; message?: string; existing?: ExistingCompany }

const numList = (v: unknown, max = 60) => (Array.isArray(v) ? v.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, max) : [])

/** En production (Vercel), les images vont dans Vercel Blob : sans BLOB_READ_WRITE_TOKEN, l'envoi échouerait (disque en lecture seule). */
const uploadsReady = () => !process.env.VERCEL || Boolean(process.env.BLOB_READ_WRITE_TOKEN) || Boolean(process.env.S3_BUCKET)
const UPLOADS_OFF = 'L’envoi d’images est momentanément indisponible. Enregistrez sans image, puis réessayez plus tard.'

export async function signup(raw: SignupInput, logo?: File | null): Promise<SignupResult> {
  try {
    return await signupUnsafe(raw, logo)
  } catch (err) {
    ;(await getClient()).logger.error({ err }, 'Inscription : erreur inattendue')
    return { ok: false, errors: {}, message: `Une erreur est survenue. Réessayez dans un instant ; si elle se répète, écrivez à ${CONTACT_EMAIL}.` }
  }
}

async function signupUnsafe(raw: SignupInput, logo?: File | null): Promise<SignupResult> {
  const d: SignupInput = {
    kind: raw.kind === 'provider' ? raw.kind : '',
    claimId: typeof raw.claimId === 'number' ? raw.claimId : null,
    companyName: clip(raw.companyName, 120),
    website: clip(raw.website),
    foundedYear: clip(raw.foundedYear, 4),
    employees: EMPLOYEES.includes(raw.employees as never) ? raw.employees : '',
    languages: (Array.isArray(raw.languages) ? raw.languages : []).filter((l) => LANGUAGES.some((x) => x.value === l)),
    summary: clip(raw.summary, 700),
    siren: clip(raw.siren, 20).replace(/\s/g, ''),
    city: clip(raw.city, 80),
    postcode: clip(raw.postcode, 10),
    country: clip(raw.country, 80),
    authority: raw.authority === true,
    types: (Array.isArray(raw.types) ? raw.types : []).filter((t) => PROVIDER_TYPES.some((p) => p.value === t)),
    categories: numList(raw.categories),
    brands: numList(raw.brands, 100),
    serviceArea: (Array.isArray(raw.serviceArea) ? raw.serviceArea : []).filter((r) => r === 'france' || REGION_VALUES.includes(r)),
    firstName: clip(raw.firstName, 80),
    lastName: clip(raw.lastName, 80),
    jobTitle: clip(raw.jobTitle, 120),
    email: clip(raw.email, 160).toLowerCase(),
    phone: clip(raw.phone, 40),
    password: typeof raw.password === 'string' ? raw.password.slice(0, 200) : '',
    passwordConfirm: typeof raw.passwordConfirm === 'string' ? raw.passwordConfirm.slice(0, 200) : '',
    consent: raw.consent === true,
    website2: clip(raw.website2),
    startedAt: Number(raw.startedAt) || 0,
  }
  // Robot : on fait comme si tout allait bien, sans rien créer.
  if (d.website2 || Date.now() - d.startedAt < 4000) return { ok: true }

  const errors = validateSignup(d)
  if (Object.keys(errors).length) return { ok: false, errors }
  const kind = d.kind as SignupKind
  const payload = await getClient()

  const taken = await payload.find({ collection: 'users', where: { email: { equals: d.email } }, limit: 1, depth: 0, overrideAccess: true })
  if (taken.docs.length)
    return { ok: false, errors: { email: 'Un compte existe déjà avec cette adresse. Connectez-vous ou réinitialisez le mot de passe.' } }

  // Revendication d'une fiche existante : vérifiée par l'équipe avant rattachement.
  let claim: { relationTo: 'providers'; value: number } | null = null
  if (d.claimId) {
    const doc = await payload.findByID({ collection: collectionOf(kind), id: d.claimId, depth: 0, overrideAccess: true }).catch(() => null)
    if (!doc) return { ok: false, errors: { kind: 'Fiche introuvable. Recommencez la recherche.' } }
    claim = { relationTo: collectionOf(kind), value: d.claimId }
  } else {
    const existing = await findExistingCompany(kind, d.companyName)
    if (existing) return { ok: false, errors: {}, existing }
  }

  // Logo facultatif (PNG, JPEG ou WebP, 2 Mo au plus).
  let logoId: number | undefined
  if (!claim && uploadsReady() && logo && typeof logo === 'object' && 'size' in logo && logo.size > 0) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(logo.type)) return { ok: false, errors: { companyName: 'Logo : format PNG, JPEG ou WebP.' } }
    if (logo.size > 2 * 1024 * 1024) return { ok: false, errors: { companyName: 'Logo : 2 Mo maximum.' } }
    try {
      const media = await payload.create({
        collection: 'media',
        overrideAccess: true,
        data: { alt: `Logo ${d.companyName}` },
        file: { data: Buffer.from(await logo.arrayBuffer()), mimetype: logo.type, name: `logo-${slugify(d.companyName)}-${Date.now()}.${logo.type.split('/')[1]}`, size: logo.size },
      })
      logoId = media.id
    } catch (err) {
      payload.logger.error({ err }, 'Inscription : logo non enregistré')
    }
  }

  // Nouvelle fiche : créée en brouillon, publiée par l'équipe après vérification.
  let companyId: number | null = null
  if (!claim) {
    const year = Number(d.foundedYear)
    const base = {
      name: d.companyName,
      website: normalizeUrl(d.website),
      siren: d.siren || undefined,
      phone: d.phone,
      email: d.email,
      summary: d.summary,
      foundedYear: Number.isInteger(year) && year > 0 ? year : undefined,
      categories: d.categories,
      languages: d.languages as never,
      logo: logoId,
      status: 'draft' as const,
      plan: 'free' as const,
      claimed: true,
    }
    try {
      const doc = await payload.create({
              collection: 'providers',
              data: {
                ...base,
                types: d.types as never,
                city: d.city,
                postcode: d.postcode,
                region: placeOf(d.postcode).region as never,
                serviceArea: d.serviceArea as never,
                employees: (d.employees || undefined) as never,
              },
              overrideAccess: true,
            })
      companyId = doc.id
    } catch (err) {
      payload.logger.error({ err }, 'Inscription : création de la fiche impossible')
      return { ok: false, errors: {}, message: 'La fiche n’a pas pu être créée. Réessayez dans un instant.' }
    }
  }

  try {
    await payload.create({
      collection: 'users',
      data: {
        email: d.email,
        password: d.password,
        name: `${d.firstName} ${d.lastName}`,
        jobTitle: d.jobTitle,
        phone: d.phone,
        role: kind,
        ...(companyId ? { [kind]: companyId } : {}),
        ...(claim ? { claim } : {}),
      },
      overrideAccess: true,
    })
  } catch (err) {
    payload.logger.error({ err }, 'Inscription : création du compte impossible')
    if (companyId) await payload.delete({ collection: collectionOf(kind), id: companyId, overrideAccess: true }).catch(() => null)
    return { ok: false, errors: {}, message: 'Le compte n’a pas pu être créé. Réessayez dans un instant.' }
  }

  const res = await payload.login({ collection: 'users', data: { email: d.email, password: d.password } })
  if (res.token) await setAuthCookie(res.token, res.exp)
  return { ok: true }
}

/* ---------- Inscription acheteur ---------- */

export type BuyerSignupInput = {
  firstName: string
  lastName: string
  company: string
  jobTitle: string
  email: string
  phone: string
  password: string
  consent: boolean
  /** Jeton remis à la fin du formulaire de devis : rattache cette demande au compte. */
  leadToken?: string
  website2: string
  startedAt: number
}
export type BuyerSignupErrors = Partial<Record<keyof BuyerSignupInput, string>>
export type BuyerSignupResult = { ok: true } | { ok: false; errors: BuyerSignupErrors; message?: string }

export async function signupBuyer(raw: BuyerSignupInput): Promise<BuyerSignupResult> {
  if (raw.website2 || Date.now() - (Number(raw.startedAt) || 0) < 3000) return { ok: true }
  const d = {
    firstName: clip(raw.firstName, 80),
    lastName: clip(raw.lastName, 80),
    company: clip(raw.company, 160),
    jobTitle: clip(raw.jobTitle, 120),
    email: clip(raw.email, 160).toLowerCase(),
    phone: clip(raw.phone, 40),
    password: typeof raw.password === 'string' ? raw.password.slice(0, 200) : '',
  }
  const errors: BuyerSignupErrors = {}
  if (!d.firstName) errors.firstName = 'Indiquez votre prénom.'
  if (!d.lastName) errors.lastName = 'Indiquez votre nom.'
  if (!EMAIL_RE.test(d.email)) errors.email = 'Adresse e-mail invalide.'
  if (d.phone && d.phone.replace(/\D/g, '').length < 9) errors.phone = 'Numéro de téléphone incomplet.'
  if (d.password.length < MIN_PASSWORD) errors.password = `Au moins ${MIN_PASSWORD} caractères.`
  if (raw.consent !== true) errors.consent = 'Acceptez les conditions pour créer le compte.'
  if (Object.keys(errors).length) return { ok: false, errors }

  const payload = await getClient()
  const taken = await payload.find({ collection: 'users', where: { email: { equals: d.email } }, limit: 1, depth: 0, overrideAccess: true })
  if (taken.docs.length) return { ok: false, errors: { email: 'Un compte existe déjà avec cette adresse. Connectez-vous ou réinitialisez le mot de passe.' } }

  let user
  try {
    user = await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: { email: d.email, password: d.password, name: `${d.firstName} ${d.lastName}`, jobTitle: d.jobTitle, phone: d.phone, companyName: d.company, role: 'buyer' },
    })
  } catch (err) {
    payload.logger.error({ err }, 'Inscription acheteur : création du compte impossible')
    return { ok: false, errors: {}, message: 'Le compte n’a pas pu être créé. Réessayez dans un instant.' }
  }

  // Demande envoyée juste avant dans ce navigateur : rattachée si le jeton est valide et l'adresse identique.
  const leadId = leadFromToken(raw.leadToken)
  if (leadId) {
    const lead = await payload.findByID({ collection: 'leads', id: leadId, depth: 0, overrideAccess: true }).catch(() => null)
    if (lead && !lead.buyer && (lead.contact?.email ?? '').toLowerCase() === d.email)
      await payload.update({ collection: 'leads', id: leadId, overrideAccess: true, data: { buyer: user.id } })
  }

  const res = await payload.login({ collection: 'users', data: { email: d.email, password: d.password } })
  if (res.token) await setAuthCookie(res.token, res.exp)
  return { ok: true }
}

/* ---------- Connexion ---------- */

export type FormState = { error?: string; ok?: string } | null

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = clip(form.get('email'), 160).toLowerCase()
  const password = typeof form.get('password') === 'string' ? String(form.get('password')) : ''
  if (!email || !password) return { error: 'Saisissez votre e-mail et votre mot de passe.' }
  const payload = await getClient()
  let isStaff = false
  try {
    const res = await payload.login({ collection: 'users', data: { email, password } })
    if (!res.token) return { error: 'E-mail ou mot de passe incorrect.' }
    await setAuthCookie(res.token, res.exp)
    isStaff = isStaffUser(res.user as never)
  } catch (err) {
    const locked = /locked/i.test(String((err as Error)?.message))
    return {
      error: locked
        ? 'Trop de tentatives : le compte est bloqué 10 minutes. Vous pouvez aussi réinitialiser le mot de passe.'
        : 'E-mail ou mot de passe incorrect.',
    }
  }
  redirect(isStaff ? '/admin' : safeNext(clip(form.get('suite'), 300)))
}

/* ---------- Connexion par code reçu par e-mail ---------- */

export type CodeState = { step: 'email' | 'code'; email: string; error?: string; info?: string } | null
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export async function requestLoginCode(_: CodeState, form: FormData): Promise<CodeState> {
  const email = clip(form.get('email'), 160).toLowerCase()
  if (!EMAIL_RE.test(email)) return { step: 'email', email, error: 'Adresse e-mail invalide.' }
  const payload = await getClient()
  const user = (await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true, showHiddenFields: true }))
    .docs[0] as { id: number; loginCodeExpires?: string | null } | undefined
  // Même réponse que le compte existe ou non (ne pas révéler les adresses inscrites).
  const sent: CodeState = { step: 'code', email, info: `Si un compte existe pour ${email}, un code à 6 chiffres vient d’y être envoyé. Il est valable 10 minutes.` }
  if (!user) return sent
  const sentAt = user.loginCodeExpires ? new Date(user.loginCodeExpires).getTime() - CODE_TTL_MS : 0
  if (Date.now() - sentAt < CODE_RESEND_MS) return { ...sent, info: 'Un code vient déjà d’être envoyé. Patientez une minute avant d’en demander un nouveau.' }
  const code = newCode()
  try {
    await payload.update({
      collection: 'users',
      id: user.id,
      overrideAccess: true,
      data: { loginCodeHash: hashCode(code, user.id), loginCodeExpires: new Date(Date.now() + CODE_TTL_MS).toISOString(), loginCodeAttempts: 0 },
    })
    const mail = loginCodeMail(code)
    await payload.sendEmail({ to: email, subject: mail.subject, html: mail.html })
  } catch (err) {
    payload.logger.error({ err }, 'Code de connexion : envoi impossible')
    return { step: 'email', email, error: 'L’e-mail n’a pas pu être envoyé. Réessayez dans un instant.' }
  }
  return sent
}

export async function verifyLoginCode(_: CodeState, form: FormData): Promise<CodeState> {
  const email = clip(form.get('email'), 160).toLowerCase()
  const code = clip(form.get('code'), 12).replace(/\D/g, '')
  const fail = (error: string): CodeState => ({ step: 'code', email, error })
  if (code.length !== 6) return fail('Saisissez les 6 chiffres du code.')
  const payload = await getClient()
  const user = (await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true, showHiddenFields: true }))
    .docs[0] as { id: number; loginCodeHash?: string | null; loginCodeExpires?: string | null; loginCodeAttempts?: number | null } | undefined
  const invalid = 'Code incorrect ou expiré.'
  if (!user?.loginCodeHash || !user.loginCodeExpires || new Date(user.loginCodeExpires).getTime() < Date.now()) return fail(invalid)
  if ((user.loginCodeAttempts ?? 0) >= CODE_MAX_ATTEMPTS) return fail('Trop d’essais : demandez un nouveau code.')
  if (!sameHash(hashCode(code, user.id), user.loginCodeHash)) {
    await payload.update({ collection: 'users', id: user.id, overrideAccess: true, data: { loginCodeAttempts: (user.loginCodeAttempts ?? 0) + 1 } })
    return fail(invalid)
  }
  // Code à usage unique.
  await payload.update({ collection: 'users', id: user.id, overrideAccess: true, data: { loginCodeHash: null, loginCodeExpires: null, loginCodeAttempts: 0 } })
  const signedIn = await openSession(payload, user.id)
  // Adresse prouvée par le code : on rattache les demandes envoyées avant la création du compte.
  await linkLeadsByEmail(payload, signedIn).catch(() => 0)
  redirect(isStaffUser(signedIn as never) ? '/admin' : safeNext(clip(form.get('suite'), 300)))
}

export async function logout() {
  await clearAuthCookie()
  redirect('/connexion?deconnecte=1')
}

export async function forgotPassword(_: FormState, form: FormData): Promise<FormState> {
  const email = clip(form.get('email'), 160).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'Adresse e-mail invalide.' }
  const payload = await getClient()
  try {
    await payload.forgotPassword({ collection: 'users', data: { email } })
  } catch (err) {
    payload.logger.error({ err }, 'Mot de passe oublié : envoi impossible')
  }
  // Même réponse que le compte existe ou non (ne pas révéler les adresses inscrites).
  return { ok: 'Si un compte existe avec cette adresse, vous allez recevoir un lien pour choisir un nouveau mot de passe.' }
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const token = clip(form.get('token'), 300)
  const password = String(form.get('password') ?? '')
  const confirm = String(form.get('confirm') ?? '')
  if (password.length < MIN_PASSWORD) return { error: `Le mot de passe doit compter au moins ${MIN_PASSWORD} caractères.` }
  if (password !== confirm) return { error: 'Les deux mots de passe ne correspondent pas.' }
  const payload = await getClient()
  try {
    const res = await payload.resetPassword({ collection: 'users', data: { token, password }, overrideAccess: true })
    if (res.token) await setAuthCookie(res.token)
  } catch {
    return { error: 'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.' }
  }
  redirect('/espace')
}

/* ---------- Espace entreprise ---------- */

async function requireCompany() {
  const user = await getSessionUser()
  if (!user) redirect('/connexion')
  const company = await getCompany(user)
  return { user, company }
}

const list = (form: FormData, key: string) => form.getAll(key).map((v) => String(v)).filter(Boolean)
const ids = (form: FormData, key: string) => list(form, key).map(Number).filter((n) => Number.isInteger(n) && n > 0)

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const { user, company } = await requireCompany()
  if (!company) return { error: 'Aucune fiche n’est encore rattachée à votre compte.' }
  const payload = await getClient()

  const siren = clip(form.get('siren'), 20).replace(/\s/g, '')
  if (siren && !/^\d{9}$/.test(siren)) return { error: 'Le SIREN compte 9 chiffres.' }
  const year = Number(form.get('foundedYear')) || null
  if (year && (year < 1800 || year > new Date().getFullYear())) return { error: 'Année de création invalide.' }

  const common = {
    summary: clip(form.get('summary'), 2000),
    website: normalizeUrl(clip(form.get('website'))),
    phone: clip(form.get('phone'), 40),
    email: clip(form.get('email'), 160) || null,
    siren: siren || null,
    vat: clip(form.get('vat'), 20) || null,
    foundedYear: year,
    categories: ids(form, 'categories'),
    languages: list(form, 'languages').filter((l) => LANGUAGES.some((x) => x.value === l)) as never,
  }

  // Certifications proposées : en attente de vérification par l'équipe (jamais publiées directement).
  const certLabels = form.getAll('cert-label').map((x) => clip(x, 120))
  const certUrls = form.getAll('cert-url').map((x) => normalizeUrl(clip(x, 300)))
  const existingReq = ((company.doc as { certificationRequests?: { label: string; url?: string | null; requestedAt?: string | null }[] })
    .certificationRequests ?? []).map(({ label, url, requestedAt }) => ({ label, url, requestedAt }))
  const removed = new Set(form.getAll('cert-remove').map(String))
  const keptReq = existingReq.filter((_, i) => !removed.has(String(i)))
  const newReq = certLabels
    .map((label, i) => ({ label, url: certUrls[i] || null, requestedAt: new Date().toISOString() }))
    .filter((r) => r.label && !keptReq.some((k) => k.label.toLowerCase() === r.label.toLowerCase()))
  const certificationRequests = [...keptReq, ...newReq].slice(0, 20)

  // Logo (facultatif) : PNG, JPEG ou WebP, 2 Mo max.
  const file = form.get('logo')
  let logo: number | undefined
  if (file && typeof file === 'object' && 'size' in file && file.size > 0) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return { error: 'Logo : format PNG, JPEG ou WebP.' }
    if (file.size > 2 * 1024 * 1024) return { error: 'Logo : 2 Mo maximum.' }
    if (!uploadsReady()) return { error: UPLOADS_OFF }
    try {
      const media = await payload.create({
        collection: 'media',
        data: { alt: `Logo ${company.doc.name}`, credit: company.doc.name },
        file: { data: Buffer.from(await file.arrayBuffer()), mimetype: file.type, name: `logo-${company.doc.slug}-${Date.now()}.${file.type.split('/')[1]}`, size: file.size },
        overrideAccess: true,
      })
      logo = media.id
    } catch (err) {
      payload.logger.error({ err }, 'Fiche : logo non enregistré')
      return { error: 'Le logo n’a pas pu être enregistré. Réessayez dans quelques minutes.' }
    }
  }

  // Bannière (facultative) : réduite dans le navigateur, 3 Mo max à l'arrivée. « remove-banner » la retire.
  const bannerFile = form.get('banner')
  let banner: number | null | undefined
  if (bannerFile && typeof bannerFile === 'object' && 'size' in bannerFile && bannerFile.size > 0) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(bannerFile.type)) return { error: 'Bannière : format PNG, JPEG ou WebP.' }
    if (bannerFile.size > 3 * 1024 * 1024) return { error: 'Bannière : 3 Mo maximum.' }
    if (!uploadsReady()) return { error: UPLOADS_OFF }
    try {
      const media = await payload.create({
        collection: 'media',
        data: { alt: `Bannière ${company.doc.name}`, credit: company.doc.name },
        file: { data: Buffer.from(await bannerFile.arrayBuffer()), mimetype: bannerFile.type, name: `banniere-${company.doc.slug}-${Date.now()}.${bannerFile.type.split('/')[1]}`, size: bannerFile.size },
        overrideAccess: true,
      })
      banner = media.id
    } catch (err) {
      payload.logger.error({ err }, 'Fiche : bannière non enregistrée')
      return { error: 'La bannière n’a pas pu être enregistrée. Réessayez dans quelques minutes.' }
    }
  } else if (form.get('remove-banner') === '1') banner = null

  try {
    if (company.kind === 'provider') {
      const types = list(form, 'types').filter((t) => PROVIDER_TYPES.some((p) => p.value === t))
      if (!types.length) return { error: 'Choisissez au moins un métier.' }
      const employees = clip(form.get('employees'), 10)
      await payload.update({
        collection: 'providers',
        id: company.doc.id,
        data: {
          ...common,
          ...(logo ? { logo } : {}),
          certificationRequests,
          ...(banner !== undefined ? { banner } : {}),
          types: types as never,
          city: clip(form.get('city'), 80),
          postcode: clip(form.get('postcode'), 10),
          region: REGION_VALUES.includes(clip(form.get('region'))) ? (clip(form.get('region')) as never) : null,
          serviceArea: list(form, 'serviceArea').filter((r) => r === 'france' || REGION_VALUES.includes(r)) as never,
          employees: (EMPLOYEES as readonly string[]).includes(employees) ? (employees as never) : null,
        },
        user,
        overrideAccess: false,
      })
    }
  } catch (err) {
    payload.logger.error({ err }, 'Espace : mise à jour de la fiche impossible')
    return { error: 'Les modifications n’ont pas pu être enregistrées.' }
  }
  revalidatePath('/espace', 'layout')
  revalidatePath(`/prestataire/${company.doc.slug}`)
  return { ok: 'Fiche enregistrée.' }
}

export async function requestOffer(_: FormState, form: FormData): Promise<FormState> {
  const { user, company } = await requireCompany()
  const payload = await getClient()
  const offer = clip(form.get('offer'), 60)
  const message = clip(form.get('message'), 1500)
  const [firstName, ...rest] = (user.name ?? '').split(' ')
  await payload.create({
    collection: 'leads',
    data: {
      type: 'upgrade',
      status: 'new',
      company: company?.doc.name ?? 'Fiche en attente',
      project: { description: [`Intérêt : ${offer || 'non précisé'}`, message].filter(Boolean).join('\n\n') },
      contact: { firstName, lastName: rest.join(' '), jobTitle: user.jobTitle ?? '', email: user.email, phone: user.phone ?? '', company: company?.doc.name ?? '' },
      tracking: { sourcePage: '/espace/offre', consent: true },
    } as never,
    overrideAccess: true,
  })
  return { ok: 'Demande envoyée : l’équipe Quel Infogérant vous recontacte pour en parler.' }
}

export async function saveAccount(_: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireCompany()
  const name = clip(form.get('name'), 120)
  if (name.length < 2) return { error: 'Indiquez votre nom.' }
  const payload = await getClient()
  await payload.update({
    collection: 'users',
    id: user.id,
    data: { name, jobTitle: clip(form.get('jobTitle'), 120), phone: clip(form.get('phone'), 40), mailDigest: form.get('mailDigest') === 'on' },
    user,
    overrideAccess: false,
  })
  revalidatePath('/espace', 'layout')
  return { ok: 'Informations enregistrées.' }
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireCompany()
  const current = String(form.get('current') ?? '')
  const next = String(form.get('next') ?? '')
  if (next.length < MIN_PASSWORD) return { error: `Le nouveau mot de passe doit compter au moins ${MIN_PASSWORD} caractères.` }
  const payload = await getClient()
  try {
    await payload.login({ collection: 'users', data: { email: user.email, password: current } })
  } catch {
    return { error: 'Mot de passe actuel incorrect.' }
  }
  await payload.update({ collection: 'users', id: user.id, data: { password: next }, overrideAccess: true })
  const res = await payload.login({ collection: 'users', data: { email: user.email, password: next } })
  if (res.token) await setAuthCookie(res.token, res.exp)
  return { ok: 'Mot de passe modifié.' }
}

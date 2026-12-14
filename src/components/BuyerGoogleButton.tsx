'use client'

import { useEffect, useState } from 'react'
import { GoogleButton } from './GoogleButton'

const BASE = '/auth/google?inscription=acheteur&suite=%2Fespace'

/**
 * « Continuer avec Google » de l'inscription acheteur. Arrivé depuis « Suivre ma demande » (fin du tunnel de devis)
 * ou depuis le lien de l'e-mail de confirmation, le jeton signé de la demande part avec : la demande est rattachée
 * au compte au retour de Google, même si l'adresse Google diffère de celle de la demande.
 */
export function BuyerGoogleButton() {
  const [href, setHref] = useState(BASE)
  useEffect(() => {
    try {
      const fromUrl = new URLSearchParams(location.search).get('suivi')
      const fromTunnel = (JSON.parse(sessionStorage.getItem('qi-buyer-prefill') ?? '{}') as { leadToken?: string }).leadToken
      const token = fromUrl || fromTunnel
      if (token) setHref(`${BASE}&suivi=${encodeURIComponent(token)}`)
    } catch {}
  }, [])
  return <GoogleButton href={href} label="Continuer avec Google" />
}

'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { BuyerSignupForm } from './BuyerSignupForm'
import { GoogleButton } from './GoogleButton'
import { Icon } from './Icons'

type Step = 'choice' | 'company' | 'buyer'

/**
 * « Créer un compte » : fenêtre en 2 temps, comme sur les grands comparateurs.
 * 1. Je cherche un prestataire informatique / Je suis un prestataire ou une marque.
 * 2a. Acheteur : formulaire court (Google ou e-mail). 2b. Entreprise : prestataire ou marque, puis le parcours d'inscription.
 */
export function SignupModal({ google, trigger }: { google: boolean; trigger: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState<Step>('choice')

  useEffect(() => {
    const d = ref.current
    if (!d) return
    const onClose = () => setStep('choice')
    d.addEventListener('close', onClose)
    return () => d.removeEventListener('close', onClose)
  }, [])

  const open = () => ref.current?.showModal()
  const close = () => ref.current?.close()

  return (
    <>
      <button type="button" className="auth-create" onClick={open} aria-haspopup="dialog">
        {trigger}
      </button>
      <dialog
        ref={ref}
        className="cm su"
        aria-labelledby="su-title"
        onClick={(e) => {
          if (e.target === ref.current) close()
        }}
      >
        <div className="su-panel">
          <button type="button" className="su-close" aria-label="Fermer" onClick={close}>
            <Icon name="x" />
          </button>
          <p className="su-logo">
            Quel Infogérant<span className="dot">.</span>
          </p>

          {step === 'choice' && (
            <>
              <h2 id="su-title">Créez votre compte</h2>
              <p className="su-sub">Sélectionnez votre type de compte</p>
              <div className="auth-choices">
                <button type="button" className="auth-create is-hl" onClick={() => setStep('buyer')}>
                  <span className="auth-create-ico is-accent">
                    <Icon name="search" />
                  </span>
                  <span className="auth-create-txt">
                    <strong>Je cherche un prestataire informatique</strong>
                    <span>Décrivez votre projet et recevez jusqu’à 3 devis de prestataires adaptés.</span>
                  </span>
                  <Icon name="arrow" />
                </button>
                <button type="button" className="auth-create" onClick={() => setStep('company')}>
                  <span className="auth-create-ico">
                    <Icon name="building" />
                  </span>
                  <span className="auth-create-txt">
                    <strong>Je suis un prestataire ou une marque</strong>
                    <span>Inscrivez ou revendiquez votre fiche, gratuitement.</span>
                  </span>
                  <Icon name="arrow" />
                </button>
              </div>
              <p className="su-foot">
                Déjà un compte ?{' '}
                <button type="button" className="linkbtn" onClick={close}>
                  Connectez-vous
                </button>
              </p>
            </>
          )}

          {step === 'company' && (
            <>
              <h2 id="su-title">Quel type de profil ?</h2>
              <p className="su-sub">Sélectionnez votre type de compte</p>
              <div className="auth-choices">
                <Link className="auth-create" href="/inscription/entreprise?type=prestataire">
                  <span className="auth-create-ico">
                    <Icon name="wrench" />
                  </span>
                  <span className="auth-create-txt">
                    <strong>Prestataire</strong>
                    <span>Infogérant, maintenance informatique, cybersécurité, cloud, réseau</span>
                  </span>
                  <Icon name="arrow" />
                </Link>
              </div>
              <p className="su-foot">
                <button type="button" className="linkbtn su-back" onClick={() => setStep('choice')}>
                  <Icon name="back" /> Retour
                </button>
              </p>
            </>
          )}

          {step === 'buyer' && (
            <>
              <h2 id="su-title">Créez votre compte</h2>
              <p className="su-sub">Trouvez le bon prestataire informatique parmi notre sélection vérifiée.</p>
              {google && (
                <>
                  <div className="auth-alt">
                    <GoogleButton href="/auth/google?inscription=acheteur&suite=%2Fespace" label="Continuer avec Google" />
                  </div>
                  <p className="auth-or">
                    <span>ou</span>
                  </p>
                </>
              )}
              <BuyerSignupForm compact />
              <p className="su-foot">
                <button type="button" className="linkbtn su-back" onClick={() => setStep('choice')}>
                  <Icon name="back" /> Retour
                </button>
              </p>
            </>
          )}
        </div>
      </dialog>
    </>
  )
}

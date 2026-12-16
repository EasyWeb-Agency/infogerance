'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { deptOf } from '@/lib/cities'
import { Icon } from './Icons'

type C = { slug: string; name: string; depts: string[] }

/** « Votre ville n'est pas dans la liste ? » : code postal → page de l'agglomération, sinon demande de devis avec le code postal. */
export function PostcodeLookup({ cities }: { cities: C[] }) {
  const router = useRouter()
  const [cp, setCp] = useState('')
  const [miss, setMiss] = useState<string | null>(null)
  const [err, setErr] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const d = deptOf(cp)
    if (!d) {
      setErr(true)
      setMiss(null)
      return
    }
    setErr(false)
    const city = cities.find((c) => c.depts.includes(d))
    if (city) router.push(`/prestataires-informatiques/${city.slug}`)
    else setMiss(cp.trim())
  }

  return (
    <div className="qi-cp">
      <form onSubmit={submit}>
        <label htmlFor="qi-cp-input">Votre ville n’est pas dans la liste ?</label>
        <div className="row">
          <input
            id="qi-cp-input"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={5}
            placeholder="Code postal, ex : 31000"
            value={cp}
            onChange={(e) => setCp(e.target.value.replace(/\D/g, ''))}
            aria-invalid={err}
          />
          <button className="btn btn-primary" type="submit">
            Trouver <Icon name="arrow" />
          </button>
        </div>
      </form>
      {err && <p className="msg is-err">Saisissez un code postal à 5 chiffres.</p>}
      {miss && (
        <p className="msg">
          Pas encore de page pour votre secteur. Décrivez votre besoin : un conseiller cherche des prestataires près de chez vous.{' '}
          <a href={`/devis?cp=${miss}`}>
            Demander 3 devis <Icon name="arrow" />
          </a>
        </p>
      )}
    </div>
  )
}

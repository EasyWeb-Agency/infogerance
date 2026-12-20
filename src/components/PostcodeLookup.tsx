'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { deptOf } from '@/lib/cities'
import { Icon } from './Icons'

type C = { slug: string; name: string; depts: string[] }

/** « Votre ville n'est pas dans la liste ? » : code postal → page de l'agglomération, sinon prestataires du département ou de la région. */
export function PostcodeLookup({ cities }: { cities: C[] }) {
  const router = useRouter()
  const [cp, setCp] = useState('')
  const [err, setErr] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const d = deptOf(cp)
    if (!d) {
      setErr(true)
      return
    }
    setErr(false)
    const city = cities.find((c) => c.depts.includes(d))
    // Pas de page ville : prestataires du département, sinon de la région (page de recherche).
    router.push(city ? `/prestataires-informatiques/${city.slug}` : `/recherche?cp=${cp.trim()}`)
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
    </div>
  )
}

import Link from 'next/link'
import { Breadcrumb } from './Breadcrumb'
import { Icon } from './Icons'

export type TextSection = { title: string; body: string[] }

/** Page de texte (à propos, méthode) : en-tête, sections H2 avec sommaire, appel à l'action. */
export function TextPage({ title, lead, crumb, sections, aside }: { title: string; lead: string; crumb: string; sections: TextSection[]; aside?: React.ReactNode }) {
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <Breadcrumb items={[{ href: '/', label: 'Accueil' }, { label: crumb }]} />
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
        </div>
      </div>
      <section className="sec-tight">
        <div className="wrap guide">
          <nav className="toc" aria-label="Sommaire">
            <strong>Sommaire</strong>
            <ol>
              {sections.map((s, i) => (
                <li key={s.title}>
                  <a href={`#s-${i + 1}`}>{s.title}</a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="prose">
            {sections.map((s, i) => (
              <div key={s.title} id={`s-${i + 1}`} className="gsec">
                <h2>{s.title}</h2>
                {s.body.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>
            ))}
            {aside}
          </div>
        </div>
      </section>
      <section className="sec-tight">
        <div className="wrap">
          <div className="helpbox">
            <div>
              <h2>Besoin d’un prestataire informatique ?</h2>
              <p>Décrivez votre besoin : un conseiller Quel Infogérant le relit et le transmet à 3 prestataires au plus.</p>
            </div>
            <Link className="btn btn-primary" href="/devis">
              Décrire mon projet <Icon name="arrow" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

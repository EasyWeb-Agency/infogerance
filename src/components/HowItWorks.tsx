import Link from 'next/link'
import { FounderAvatar } from './Founder'
import { Icon } from './Icons'

/** « Comment ça marche » : 3 cartes, chacune avec un aperçu d'écran dessiné en HTML (aucune donnée réelle affichée). */
export function HowItWorks() {
  return (
    <section className="qi-how2" aria-labelledby="how-title">
      <div className="wrap">
        <h2 className="qi-h2" id="how-title">
          Comment ça marche
        </h2>
        <p className="qi-sub">Gratuit pour votre entreprise. Vous décrivez votre besoin, on vous met en relation avec les bons prestataires.</p>
        <ol className="how-cards">
          <li>
            <div className="how-vis" aria-hidden="true">
              <div className="mock">
                <div className="mock-progress">
                  <span className="track">
                    <i style={{ width: '33%' }} />
                  </span>
                  <span>Étape 1 sur 3</span>
                </div>
                <b className="mock-q">Votre besoin ?</b>
                <div className="mock-choices">
                  <span className="on">
                    <Icon name="layers" /> Infogérance
                  </span>
                  <span>
                    <Icon name="wrench" /> Maintenance
                  </span>
                  <span>
                    <Icon name="shield" /> Cybersécurité
                  </span>
                  <span>
                    <Icon name="globe" /> Cloud
                  </span>
                </div>
              </div>
            </div>
            <div className="how-txt">
              <h3>
                <span className="n">1</span> Décrivez votre besoin
              </h3>
              <p>Services, nombre de postes, code postal : deux minutes suffisent.</p>
            </div>
          </li>
          <li>
            <div className="how-vis" aria-hidden="true">
              <div className="mock mock-call">
                <div className="call-head">
                  <FounderAvatar size={44} />
                  <div>
                    <b>Conseiller Quel Infogérant</b>
                    <span>
                      <Icon name="phone" /> Rappel sous 24 h ouvrées
                    </span>
                  </div>
                </div>
                <ul>
                  <li>
                    <Icon name="check" /> Nombre de postes et sites
                  </li>
                  <li>
                    <Icon name="check" /> Situation actuelle
                  </li>
                  <li>
                    <Icon name="check" /> Budget et délai
                  </li>
                </ul>
              </div>
            </div>
            <div className="how-txt">
              <h3>
                <span className="n">2</span> Un conseiller vous rappelle
              </h3>
              <p>Il précise votre projet avec vous et choisit les prestataires adaptés à votre taille et à votre secteur.</p>
            </div>
          </li>
          <li>
            <div className="how-vis" aria-hidden="true">
              <div className="mock mock-quotes">
                {['A', 'B', 'C'].map((l, i) => (
                  <div key={l} className="q-row">
                    <span className="q-logo">{l}</span>
                    <div>
                      <b>Prestataire {l}</b>
                      <span>{['Infogérance · près de chez vous', 'Infogérance · même département', 'Cybersécurité · à distance'][i]}</span>
                    </div>
                    <em>Devis reçu</em>
                  </div>
                ))}
              </div>
            </div>
            <div className="how-txt">
              <h3>
                <span className="n is-accent">3</span> Recevez jusqu’à 3 devis
              </h3>
              <p>Comparez, échangez, choisissez. Sans engagement : vous restez libre de ne rien signer.</p>
            </div>
          </li>
        </ol>
        <div className="how-cta">
          <Link className="btn btn-primary" href="/devis">
            Demander 3 devis gratuits <Icon name="arrow" />
          </Link>
        </div>
      </div>
    </section>
  )
}

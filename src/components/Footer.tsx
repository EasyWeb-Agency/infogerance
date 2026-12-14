import Link from 'next/link'
import { Icon } from './Icons'
import { NewsletterForm } from './NewsletterForm'

export function Footer() {
  return (
    <>
      <div className="news-band">
        <div className="wrap">
          <div>
            <h2>Restez informé : cybersécurité, NIS 2, infogérance</h2>
            <p>Nos guides pour dirigeants de PME, une fois par mois.</p>
          </div>
          <div style={{ flex: '0 1 560px', minWidth: 0 }}>
            <NewsletterForm />
          </div>
        </div>
      </div>
      <footer>
        <div className="wrap">
          <div className="fgrid">
            <div>
              <div className="logo">
                Quel Infogérant<span className="dot">.</span>
              </div>
              <div className="base">Le comparateur des prestataires informatiques</div>
            </div>
            <div className="fcol">
              <h4>Navigation</h4>
              <ul>
                <li><Link href="/infogerance">Infogérance</Link></li>
                <li><Link href="/maintenance-informatique">Maintenance informatique</Link></li>
                <li><Link href="/cybersecurite">Cybersécurité</Link></li>
                <li><Link href="/prestataires-informatiques">Prestataires informatiques</Link></li>
                <li><Link href="/guides">Guides</Link></li>
              </ul>
            </div>
            <div className="fcol">
              <h4>Par ville</h4>
              <ul>
                <li><Link href="/infogerance/paris">Infogérance à Paris</Link></li>
                <li><Link href="/infogerance/lyon">Infogérance à Lyon</Link></li>
                <li><Link href="/infogerance/toulouse">Infogérance à Toulouse</Link></li>
                <li><Link href="/infogerance/nantes">Infogérance à Nantes</Link></li>
                <li><Link href="/infogerance/bordeaux">Infogérance à Bordeaux</Link></li>
                <li><Link href="/devis">Demander 3 devis</Link></li>
              </ul>
            </div>
            <div className="fcol">
              <h4>À propos</h4>
              <ul>
                <li><Link href="/a-propos">Notre mission</Link></li>
                <li><Link href="/methodologie">Notre méthode de classement</Link></li>
                <li><Link href="/referencer-mon-entreprise">Référencer mon entreprise</Link></li>
                <li><Link href="/tarifs">Tarifs pour les entreprises</Link></li>
                <li><a href="#contact">Nous contacter</a></li>
              </ul>
            </div>
            <div className="fcol">
              <h4>Suivez-nous</h4>
              <div className="social">
                <a href="#" aria-label="LinkedIn"><Icon name="in" /></a>
                <a href="#" aria-label="YouTube"><Icon name="yt" /></a>
                <a href="#" aria-label="X"><Icon name="x" /></a>
              </div>
            </div>
            <div className="mission">Une comparaison indépendante, gratuite pour les entreprises.</div>
          </div>
          <div className="legal">
            <span>© {new Date().getFullYear()} Quel Infogérant. Tous droits réservés.</span>
            <nav>
              <Link href="/mentions-legales">Mentions légales</Link>
              <Link href="/confidentialite">Politique de confidentialité</Link>
              <Link href="/cgv">CGV</Link>
              <Link href="/confidentialite#s-7">Cookies</Link>
              <Link href="/plan-du-site">Plan du site</Link>
            </nav>
          </div>
        </div>
      </footer>
    </>
  )
}

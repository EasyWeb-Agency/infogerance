import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { withOg } from "@/lib/og";
import { Icon } from "@/components/Icons";
import { Faq } from "@/components/Faq";
import { HeroQuoteStart } from "@/components/HeroQuoteStart";
import { HeroCarousel, type Slide } from "@/components/HeroCarousel";
import { FranceMap } from "@/components/FranceMap";
import { HowItWorks } from "@/components/HowItWorks";
import { FounderAvatar } from "@/components/Founder";
import { articleHref, getArticles } from "@/lib/editorial";
import { getServices, getServicesTree } from "@/lib/catalog";
import { CITIES, MIN_PROVIDERS_PER_PAGE } from "@/lib/cities";
import { filterByCity, getAllProviders } from "@/lib/providers";
import { categoryHref } from "@/lib/urls";

export const revalidate = 3600;

export const metadata: Metadata = withOg(
  {
    title: {
      absolute:
        "Infogérance, maintenance informatique et cybersécurité : 3 devis gratuits | Quel Infogérant",
    },
    description:
      "Trouvez le bon expert en infogérance, maintenance informatique et cybersécurité. Décrivez votre besoin et recevez gratuitement 3 devis de prestataires vérifiés.",
    alternates: { canonical: "/" },
  },
  { heading: "Trouvez le bon expert en infogérance et cybersécurité." },
);

/** Photos du carrousel (public/img/hero-*.jpg), une par service. */
const SLIDES: Slide[] = [
  {
    src: "/img/hero-infogerance.jpg",
    alt: "Technicien informatique au travail dans les bureaux d’une PME",
    label: "Infogérance",
  },
  {
    src: "/img/hero-maintenance.jpg",
    alt: "Intervention de maintenance sur un poste de travail",
    label: "Maintenance",
  },
  {
    src: "/img/hero-cybersecurite.jpg",
    alt: "Surveillance de la sécurité informatique sur plusieurs écrans",
    label: "Cybersécurité",
  },
  {
    src: "/img/hero-cloud.jpg",
    alt: "Baie de serveurs dans un centre de données",
    label: "Cloud",
  },
  {
    src: "/img/hero-reseau.jpg",
    alt: "Câblage réseau et switch dans une baie informatique",
    label: "Réseau",
  },
];

/** Cartes « Que cherchez-vous ? » : photos Unsplash (licence libre) dans public/img/cat. */
const CATS = [
  {
    path: "infogerance",
    name: "Infogérance",
    img: "/img/cat/photo-infogerance.webp",
  },
  {
    path: "maintenance-informatique",
    name: "Maintenance informatique",
    img: "/img/cat/photo-maintenance.webp",
  },
  {
    path: "cybersecurite",
    name: "Cybersécurité",
    img: "/img/cat/photo-cybersecurite.webp",
  },
  {
    path: "infogerance/reseau",
    name: "Réseau",
    img: "/img/cat/photo-reseau.webp",
  },
  {
    path: "infogerance/serveurs-hebergement",
    name: "Serveurs et hébergement",
    img: "/img/cat/photo-serveurs.webp",
  },
  {
    path: "infogerance/cloud",
    name: "Cloud",
    img: "/img/cat/photo-cloud.webp",
  },
  {
    path: "infogerance/pme",
    name: "Infogérance pour PME",
    img: "/img/cat/photo-pme.webp",
  },
];

/** Actualité mise en avant (sourcée et datée). À remplacer par le dernier article quand la rubrique existera. */
const NEWS = {
  date: "2026-12-15",
  dateLabel: "15 décembre 2026",
  title: "NIS 2 : la loi Résilience est définitivement adoptée",
  text: [
    "Le Parlement a adopté le 15 décembre 2026 le texte qui transpose la directive européenne NIS 2. Environ 15 000 entreprises et collectivités sont concernées, contre quelques centaines avec la directive précédente.",
    "Les entités visées devront s’enregistrer auprès de l’ANSSI et signaler leurs incidents importants : première alerte sous 24 h, notification sous 72 h, rapport final sous un mois. Les décrets d’application préciseront qui est concerné.",
  ],
  source: {
    name: "IT-Connect, 16 décembre 2026",
    url: "https://www.it-connect.fr/nis-2-loi-resilience-adoptee/",
  },
  timeline: [
    {
      date: "Oct. 2024",
      label: "Date limite de transposition fixée par l’Union européenne",
    },
    {
      date: "Juil. 2026",
      label:
        "La Commission européenne saisit la Cour de justice contre la France",
    },
    {
      date: "15 déc. 2026",
      label: "Adoption définitive par le Parlement",
      now: true,
    },
    {
      date: "À venir",
      label:
        "Promulgation, puis décrets d’application et enregistrement auprès de l’ANSSI",
      next: true,
    },
  ],
};

/** Citation du fondateur : image de fond et portrait à fournir (en attendant, photo du carrousel et monogramme). */
const QUOTE = {
  text: "Choisir un prestataire informatique, c’est confier les clés de son entreprise. Quel Infogérant est né pour ça : comparer sur des informations vérifiées, puis parler aux bons interlocuteurs.",
  name: "Alexis Chretinat",
  role: "Fondateur de Quel Infogérant",
  background: "/img/hero-infogerance.jpg",
  photo: null as string | null,
};

const FAQ = [
  {
    q: "Le service est-il vraiment gratuit pour mon entreprise ?",
    a: "Oui. Décrire votre besoin, être rappelé et recevoir les devis ne vous coûte rien et ne vous engage à rien. Ce sont les prestataires qui paient pour être mis en relation.",
  },
  {
    q: "Comment les prestataires sont-ils choisis ?",
    a: "Selon votre besoin, votre taille et votre localisation : services proposés, zone d’intervention, certifications publiées et avis. Le classement ne dépend jamais d’un abonnement payé par le prestataire.",
  },
  {
    q: "Combien de prestataires vont me contacter ?",
    a: "Trois au maximum. Vos coordonnées ne sont transmises qu’aux prestataires retenus pour votre demande.",
  },
  {
    q: "Quelle différence entre infogérance et maintenance informatique ?",
    a: "La maintenance couvre surtout le dépannage et l’entretien du matériel. L’infogérance va plus loin : le prestataire prend en charge le fonctionnement de votre informatique au quotidien (supervision, sauvegardes, sécurité, support), en général pour un forfait mensuel par poste.",
  },
];

export default async function Home() {
  const [tree, services, providers, guides] = await Promise.all([
    getServicesTree().catch(() => []),
    getServices().catch(() => []),
    getAllProviders().catch(() => []),
    getArticles(undefined, 3).catch(() => []),
  ]);
  const options = tree
    .map((n) => n.service)
    .filter((s) => s.slug !== "prestataires-informatiques");
  // Chiffres réels : prestataires publiés, villes qui ont une page (au moins 3 prestataires).
  const byCity = CITIES.map((city) => ({
    city,
    all: filterByCity(providers, city),
  }));
  const mapCities = byCity
    .filter((c) => c.all.length >= MIN_PROVIDERS_PER_PAGE)
    .map((c) => ({
      slug: c.city.slug,
      name: c.city.name,
      count: c.all.length,
      depts: c.city.depts,
      href: `/prestataires-informatiques/${c.city.slug}`,
    }));
  // Cartes catégories : seulement les services qui existent en base.
  const byPath = new Map(services.map((s) => [s.path, s]));
  const cats = CATS.flatMap((c) => {
    const s = byPath.get(c.path);
    return s ? [{ name: c.name, img: c.img, href: categoryHref(s) }] : [];
  });
  return (
    <>
      <div
        className="hero qi-home-hero"
        aria-roledescription="carrousel"
        aria-label="Services comparés sur Quel Infogérant"
      >
        <HeroCarousel slides={SLIDES} />
        <div className="wrap">
          <div className="copy">
            <h1>
              Trouvez le bon expert en infogérance et cybersécurité
              <span className="dot">.</span>
            </h1>
            <p className="lead">
              Recevez gratuitement 3 devis de prestataires vérifiés, en quelques
              minutes.
            </p>
            <HeroQuoteStart
              options={options.map((s) => ({
                value: s.slug ?? "",
                label: s.name,
              }))}
            />
            <p className="qi-trust">
              <Icon name="shield" />
              <span>Comparaison indépendante</span>
              <span className="sep">•</span>
              <span>Prestataires vérifiés</span>
              <span className="sep">•</span>
              <span>Gratuit</span>
            </p>
          </div>
        </div>
      </div>

      <HowItWorks />

      <section className="qi-cats-band">
        <div className="wrap qi-sec">
          <h2 className="qi-h2">Que cherchez-vous ?</h2>
          <ul className="qi-cats">
            {cats.map((c) => (
              <li key={c.href}>
                <Link href={c.href}>
                  <span className="img">
                    <Image
                      src={c.img}
                      alt=""
                      width={360}
                      height={270}
                      sizes="(max-width:900px) 45vw, 300px"
                    />
                  </span>
                  <span className="nm">{c.name}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/plan-du-site" className="is-all">
                <span className="img">
                  <Icon name="grid" />
                </span>
                <span className="nm">Tous les services</span>
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {mapCities.length >= 3 && (
        <section className="wrap qi-sec">
          <div className="qi-sec-head">
            <h2 className="qi-h2">
              Prestataires informatiques près de chez vous
            </h2>
            <Link className="qi-more" href="/prestataires-informatiques">
              Tout l’annuaire <Icon name="arrow" />
            </Link>
          </div>
          <FranceMap cities={mapCities} />
        </section>
      )}

      <section className="wrap qi-sec">
        <div className="qi-news">
          <div className="qi-news-txt">
            <p className="qi-news-tag">
              Actualité · <time dateTime={NEWS.date}>{NEWS.dateLabel}</time>
            </p>
            <h2>{NEWS.title}</h2>
            {NEWS.text.map((t) => (
              <p key={t.slice(0, 20)}>{t}</p>
            ))}
            <div className="qi-news-cta">
              <Link
                className="btn btn-primary"
                href="/devis?besoin=cybersecurite"
              >
                Faire le point avec un expert <Icon name="arrow" />
              </Link>
              <Link className="qi-link-light" href="/cybersecurite">
                Prestataires en cybersécurité <Icon name="arrow" />
              </Link>
            </div>
            <p className="qi-news-src">
              Source :{" "}
              <a href={NEWS.source.url} target="_blank" rel="noopener">
                {NEWS.source.name}
              </a>
            </p>
          </div>
          <ol className="qi-news-tl" aria-label="Calendrier de NIS 2 en France">
            {NEWS.timeline.map((e) => (
              <li
                key={e.label}
                className={e.now ? "is-now" : e.next ? "is-next" : ""}
              >
                <span className="d">{e.date}</span>
                <span className="l">{e.label}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="qi-quote">
        <Image
          src={QUOTE.background}
          alt=""
          fill
          sizes="100vw"
          className="bg"
        />
        <div className="wrap">
          <span className="mark" aria-hidden="true">
            “
          </span>
          <blockquote>{QUOTE.text}</blockquote>
          <div className="who">
            {QUOTE.photo ? (
              <Image
                src={QUOTE.photo}
                alt=""
                width={64}
                height={64}
                className="ph"
              />
            ) : (
              <FounderAvatar size={64} />
            )}
            <div>
              <b>{QUOTE.name}</b>
              <span>{QUOTE.role}</span>
            </div>
          </div>
        </div>
      </section>

      {guides.length > 0 && (
        <section className="wrap qi-sec">
          <h2 className="qi-h2">Bien choisir son prestataire</h2>
          <ul className="qi-guides">
            {guides.map((g) => (
              <li key={g.id}>
                <Link href={articleHref(g)}>
                  <h3>{g.title}</h3>
                  {g.excerpt && <p>{g.excerpt}</p>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wrap qi-sec">
        <h2 className="qi-h2">Questions fréquentes</h2>
        <Faq items={FAQ} />
      </section>

      <section className="qi-pro">
        <div className="wrap">
          <div>
            <h2>
              Prestataire informatique ? Votre entreprise est peut-être déjà
              référencée.
            </h2>
            <p>
              Réclamez votre fiche gratuitement : complétez vos services, vos
              certifications et recevez des demandes qualifiées.
            </p>
          </div>
          <Link className="btn qi-btn-orange" href="/referencer-mon-entreprise">
            Réclamer ma fiche <Icon name="arrow" />
          </Link>
        </div>
      </section>
    </>
  );
}

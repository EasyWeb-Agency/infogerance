"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { submitCallback } from "@/lib/lead-actions";
import { FOUNDER, FounderAvatar } from "./Founder";
import { Icon } from "./Icons";

/**
 * Pop-up de sortie, une seule par visite.
 * - Formulaire de devis : proposition de rappel (téléphone + site facultatif).
 * - Autres pages : « On vous aide à choisir ? » (projet / prix / question).
 * Ordinateur seulement : la souris quitte la fenêtre par le haut (ou croix/logo du tunnel). Téléphone et tablette : jamais automatique.
 * Moins intrusive (retour utilisateurs du 03/12/2026) : au moins 45 s sur le site, un intérêt réel (2 pages vues ou la moitié
 * de la page lue), et la souris doit rester hors de la fenêtre un court instant (un passage vers les onglets ne suffit pas).
 */

const SHOWN = "qi-exit-shown";
const SENT = "qi-lead-sent";
const VISIT = "qi-visit";
const MIN_DELAY = 45000;
const LEAVE_DELAY = 600;
const PREFIXES = ["+33", "+32", "+41", "+352", "+49", "+39", "+34", "+44"];

const store = {
  get: (k: string) => {
    try {
      return sessionStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v = "1") => {
    try {
      sessionStorage.setItem(k, v);
    } catch {}
  },
};

function readVisit(): { start: number; pages: number } {
  try {
    const v = JSON.parse(store.get(VISIT) ?? "null");
    if (v && typeof v.start === "number" && typeof v.pages === "number")
      return v;
  } catch {}
  return { start: Date.now(), pages: 0 };
}

type View = "choose" | "callback" | "done";

export function ExitIntent() {
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const isQuote = pathname.startsWith("/devis");
  const [view, setView] = useState<View>(isQuote ? "callback" : "choose");
  const [phone, setPhone] = useState("");
  const [prefix, setPrefix] = useState("+33");
  const [site, setSite] = useState("");
  const [hp, setHp] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const openedAt = useRef(0);

  const quoteHref = "/devis";

  // Durée et pages vues comptées sur toute la visite (onglet), pas seulement sur la page.
  useEffect(() => {
    const v = readVisit();
    store.set(VISIT, JSON.stringify({ start: v.start, pages: v.pages + 1 }));
  }, [pathname]);

  useEffect(() => {
    const auto = !store.get(SHOWN) && !store.get(SENT);
    let readHalf = false;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0 || window.scrollY / max >= 0.5) readHalf = true;
    };

    const canShow = () => {
      const visit = readVisit();
      return (
        Date.now() - visit.start > MIN_DELAY &&
        (visit.pages >= 2 || readHalf) &&
        !store.get(SHOWN) &&
        !store.get(SENT) &&
        !document.querySelector("dialog[open]")
      );
    };

    const show = () => {
      if (!canShow()) return;
      open();
      cleanup();
    };

    // La souris doit rester hors de la fenêtre (par le haut) un court instant : un retour dans la page annule.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onMouseOut = (e: MouseEvent) => {
      if (e.relatedTarget || e.clientY > 0) return;
      clearTimeout(timer);
      timer = setTimeout(show, LEAVE_DELAY);
    };
    const onMouseOver = () => clearTimeout(timer);

    // Bouton « Être rappelé » du tunnel : ouverture à la demande.
    const onCallback = () => {
      if (ref.current?.open) return;
      open(true);
    };
    // Téléphone et tablette (écran tactile) : aucune pop-up de sortie automatique (choix du 01/12/2026) ;
    // seul le bouton « Être rappelé » l'ouvre, à la demande.
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    // Croix ou logo du tunnel (ordinateur) : la pop-up remplace la sortie, une seule fois par visite.
    const onExit = (e: Event) => {
      if (coarse || store.get(SHOWN) || store.get(SENT) || ref.current?.open)
        return;
      (e as CustomEvent<{ handled: boolean }>).detail.handled = true;
      open();
    };
    window.addEventListener("qi:callback", onCallback);
    window.addEventListener("qi:exit", onExit);

    const cleanup = () => {
      clearTimeout(timer);
      document.removeEventListener("mouseout", onMouseOut);
      document.removeEventListener("mouseover", onMouseOver);
      window.removeEventListener("scroll", onScroll);
    };
    if (auto && !coarse) {
      document.addEventListener("mouseout", onMouseOut);
      document.addEventListener("mouseover", onMouseOver);
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    return () => {
      cleanup();
      window.removeEventListener("qi:callback", onCallback);
      window.removeEventListener("qi:exit", onExit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isQuote]);

  function open(direct = false) {
    if (!direct) store.set(SHOWN);
    setView(isQuote || direct ? "callback" : "choose");
    setError("");
    openedAt.current = Date.now();
    ref.current?.showModal();
    document.body.classList.add("mm-lock");
  }

  const close = () => ref.current?.close();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (phone.replace(/\D/g, "").length < 9) {
      setError("Indiquez un numéro pour que l’on vous rappelle.");
      document.getElementById("ex-phone")?.focus();
      return;
    }
    setPending(true);
    let brief = "";
    try {
      brief = sessionStorage.getItem("qi-brief") || "";
    } catch {}
    const res = await submitCallback({
      phone:
        phone.trim().startsWith("+") || phone.trim().startsWith("00")
          ? phone
          : `${prefix} ${phone}`,
      brief: isQuote ? brief : "",
      site,
      hp,
      trigger: isQuote ? "exit_quote" : "exit_site",
      sourcePage: pathname,
      startedAt: openedAt.current,
    });
    setPending(false);
    if (res.ok) {
      store.set(SENT);
      setView("done");
    } else
      setError(res.errors?.phone ?? res.message ?? "Une erreur est survenue.");
  }

  if (isQuote)
    return (
      <dialog
        ref={ref}
        className="cm ex ex-tn"
        aria-labelledby="ex-title"
        onClose={() => document.body.classList.remove("mm-lock")}
        onClick={(e) => e.target === ref.current && close()}
      >
        <div className="cm-panel">
          <button
            type="button"
            className="ex-tn-close"
            onClick={close}
            aria-label="Fermer"
          >
            <Icon name="x" />
          </button>
          <div className="ex-tn-who">
            <FounderAvatar size={72} />
            <div>
              <strong>{FOUNDER.name}</strong>
              <span>{FOUNDER.role}</span>
            </div>
          </div>
          {view === "done" ? (
            <div className="ex-tn-body" role="status">
              <h2 id="ex-title">C’est noté, on vous rappelle.</h2>
              <p>
                Un conseiller Quel Infogérant vous rappelle au numéro indiqué pour préparer
                votre demande avec vous.
              </p>
              <button
                type="button"
                className="btn btn-primary ex-tn-cta"
                onClick={close}
              >
                Continuer ma demande
              </button>
            </div>
          ) : (
            <form className="ex-tn-body" onSubmit={onSubmit} noValidate>
              <h2 id="ex-title">
                Attendez ! On vous aide à préparer votre demande.
              </h2>
              <p>
                Un conseiller Quel Infogérant vous rappelle pour faire le point : ce qu’il
                faut préciser pour que les prestataires chiffrent juste et que
                leurs devis se comparent vraiment. Quelques minutes au
                téléphone, gratuitement.
              </p>
              <div className="qhp" aria-hidden="true">
                <label>
                  Ne pas remplir
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={hp}
                    onChange={(e) => setHp(e.target.value)}
                  />
                </label>
              </div>
              <div className={`ex-tn-phone${error ? " is-invalid" : ""}`}>
                <label className="sr-only" htmlFor="ex-prefix">
                  Indicatif
                </label>
                <select
                  id="ex-prefix"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                >
                  {PREFIXES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
                <label className="sr-only" htmlFor="ex-phone">
                  Téléphone
                </label>
                <input
                  id="ex-phone"
                  type="tel"
                  autoComplete="tel-national"
                  placeholder="06 12 34 56 78"
                  value={phone}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "ex-err" : undefined}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setError("");
                  }}
                />
              </div>
              {error && (
                <p className="qerr" id="ex-err" role="alert">
                  {error}
                </p>
              )}
              <label className="sr-only" htmlFor="ex-site">
                Site de votre entreprise (facultatif)
              </label>
              <input
                id="ex-site"
                className="ex-tn-site"
                type="text"
                inputMode="url"
                placeholder="Site de votre entreprise (facultatif)"
                value={site}
                onChange={(e) => setSite(e.target.value)}
              />
              <button className="btn btn-primary ex-tn-cta" disabled={pending}>
                {pending ? "Envoi…" : "Être rappelé"}
              </button>
              <p className="ex-tn-free">Gratuit et sans engagement</p>
              <button type="button" className="ex-tn-skip" onClick={close}>
                Non merci, je continue ma demande
              </button>
            </form>
          )}
        </div>
      </dialog>
    );

  return (
    <dialog
      ref={ref}
      className="cm ex"
      aria-labelledby="ex-title"
      onClose={() => document.body.classList.remove("mm-lock")}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="cm-panel">
        <div className="cm-head">
          <FounderAvatar size={44} />
          <div className="cm-head-txt">
            <p className="cm-eyebrow">
              {view === "done" ? "C’est noté" : "Avant de partir"}
            </p>
            <h2 id="ex-title">
              {view === "done"
                ? "Un conseiller vous rappelle"
                : view === "callback" && isQuote
                  ? "On vous rappelle pour finir votre demande ?"
                  : view === "callback"
                    ? "Un conseiller vous rappelle"
                    : "On vous aide à choisir ?"}
            </h2>
          </div>
          <button
            type="button"
            className="cm-close"
            onClick={close}
            aria-label="Fermer"
          >
            <Icon name="x" />
          </button>
        </div>

        <div className="cm-body ex-body">
          {view === "choose" && (
            <>
              <p className="ex-intro">
                Un conseiller Quel Infogérant vous oriente gratuitement, sans engagement.
              </p>
              <ul className="ex-choices">
                <li>
                  <a
                    className="cm-subject-like"
                    href={quoteHref}
                    onClick={close}
                  >
                    <Icon name="rocket" />
                    <span>
                      <strong>J’ai un projet</strong>
                      <small>Recevez jusqu’à 3 devis de prestataires</small>
                    </span>
                    <Icon name="arrow" />
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    className="cm-subject-like"
                    onClick={() => setView("callback")}
                  >
                    <Icon name="euro" />
                    <span>
                      <strong>Je cherche un prix</strong>
                      <small>Un conseiller vous rappelle pour en parler</small>
                    </span>
                    <Icon name="arrow" />
                  </button>
                </li>
                <li>
                  <a
                    className="cm-subject-like"
                    href="#contact-autre"
                    onClick={close}
                  >
                    <Icon name="mail" />
                    <span>
                      <strong>J’ai une question</strong>
                      <small>Écrivez à l’équipe Quel Infogérant</small>
                    </span>
                    <Icon name="arrow" />
                  </a>
                </li>
              </ul>
            </>
          )}

          {view === "callback" && (
            <form onSubmit={onSubmit} noValidate className="ex-form">
              <p className="ex-intro">
                {isQuote
                  ? "Laissez votre numéro : un conseiller Quel Infogérant vous rappelle et complète la demande avec vous."
                  : "Laissez votre numéro : un conseiller Quel Infogérant vous rappelle pour parler de votre projet et de son budget."}
              </p>
              <div className="qhp" aria-hidden="true">
                <label>
                  Ne pas remplir
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={hp}
                    onChange={(e) => setHp(e.target.value)}
                  />
                </label>
              </div>
              <div className="qinput">
                <label htmlFor="ex-phone">Téléphone</label>
                <input
                  id="ex-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "ex-err" : undefined}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setError("");
                  }}
                />
                {error && (
                  <p className="qerr" id="ex-err" role="alert">
                    {error}
                  </p>
                )}
              </div>
              <div className="qinput">
                <label htmlFor="ex-site">
                  Site de votre entreprise{" "}
                  <span className="qopt-hint">facultatif</span>
                </label>
                <input
                  id="ex-site"
                  type="text"
                  inputMode="url"
                  placeholder="www.exemple.fr"
                  value={site}
                  onChange={(e) => setSite(e.target.value)}
                />
              </div>
              <p className="ex-legal">
                Votre numéro sert uniquement à vous rappeler.{" "}
                <a href="/confidentialite">Confidentialité</a>
              </p>
              <div className="ex-actions">
                {!isQuote && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setView("choose")}
                  >
                    Retour
                  </button>
                )}
                <button className="btn btn-primary" disabled={pending}>
                  {pending ? "Envoi…" : "Être rappelé"}
                </button>
              </div>
            </form>
          )}

          {view === "done" && (
            <div className="cm-done" role="status">
              <span className="cm-done-ico">
                <Icon name="check" />
              </span>
              <p>Merci. Un conseiller Quel Infogérant vous rappelle au numéro indiqué.</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={close}
              >
                Fermer
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

import { Faq } from './Faq'

type Section = { id?: string | null; title: string; body: string }
type Question = { id?: string | null; question: string; answer: string }

/** Guide (sommaire + sections H2) puis FAQ, avec les données structurées FAQPage. */
export function GuideFaq({
  guide,
  faq,
  eyebrow,
  faqTitle,
}: {
  guide: Section[]
  faq: Question[]
  eyebrow: string
  faqTitle: string
}) {
  return (
    <>
      {faq.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: faq.map((q) => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.answer } })),
            }),
          }}
        />
      )}
      {guide.length > 0 && (
        <section id="guide" className="sec-tight">
          <div className="wrap guide">
            <nav className="toc" aria-label="Sommaire du guide">
              <strong>Sommaire</strong>
              <ol>
                {guide.map((s, i) => (
                  <li key={s.id ?? i}>
                    <a href={`#guide-${i + 1}`}>{s.title}</a>
                  </li>
                ))}
                {faq.length > 0 && (
                  <li>
                    <a href="#faq">Questions fréquentes</a>
                  </li>
                )}
              </ol>
            </nav>
            <div className="prose">
              <p className="eyebrow-sm">{eyebrow}</p>
              {guide.map((s, i) => (
                <div key={s.id ?? i} id={`guide-${i + 1}`} className="gsec">
                  <h2>{s.title}</h2>
                  {s.body.split(/\n\s*\n/).map((para, j) => (
                    <p key={j}>{para}</p>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      {faq.length > 0 && (
        <section id="faq" className="sec-tight">
          <div className="wrap narrow">
            <h2 className="h2">{faqTitle}</h2>
            <Faq items={faq.map((q) => ({ q: q.question, a: q.answer }))} />
          </div>
        </section>
      )}
    </>
  )
}

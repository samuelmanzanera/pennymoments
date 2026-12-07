import Reveal from "./Reveal";

const QUOTES = [
  {
    initials: "SM",
    name: "Sarah, maman de deux enfants",
    quote:
      "J'ai créé notre budget avec le modèle famille en cinq minutes, un soir sur le canapé. Le dimanche, le bilan tombe tout seul — et le coach m'a aidée à démarrer un fonds d'urgence sans y penser.",
  },
  {
    initials: "TL",
    name: "Thomas & Léa, en couple depuis 6 ans",
    quote:
      "Le rendez-vous budget hebdo a changé nos conversations sur l'argent. On ajuste le plan ensemble, sans reproches. Et la leçon « parler budget à deux » a tout déclenché.",
  },
  {
    initials: "MB",
    name: "Marion, en congé parental",
    quote:
      "Je note tout à la voix, même avec le bébé sur le bras. Et les leçons m'ont permis de comprendre enfin ce qu'est un fonds d'urgence.",
  },
];

export default function Testimonials() {
  return (
    <section className="section section-tinted" id="temoignages">
      <div className="container">
        <Reveal>
          <p className="section-eyebrow">Témoignages</p>
          <h2>Des familles qui respirent mieux.</h2>
        </Reveal>
        <div className="quotes">
          {QUOTES.map((q, i) => (
            <Reveal key={q.initials} delay={i * 90}>
              <figure className="quote-card">
                <blockquote>« {q.quote} »</blockquote>
                <figcaption>
                  <span className="quote-avatar" aria-hidden="true">
                    {q.initials}
                  </span>
                  <span>{q.name}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

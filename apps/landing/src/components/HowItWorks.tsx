import Reveal from "./Reveal";

const STEPS = [
  {
    step: "1",
    title: "Créez votre plan en 5 minutes",
    text: "Logement, courses, bébé, transport… Nos suggestions de catégories remplissent déjà 80 % du travail. Ajustez, validez, c'est prêt.",
  },
  {
    step: "2",
    title: "Notez vos dépenses en 3 secondes",
    text: "Trois taps, ou simplement la voix : « 15 euros boulangerie ». L'application comprend le montant, le commerçant et la catégorie.",
  },
  {
    step: "3",
    title: "Suivez votre bilan chaque semaine",
    text: "Un résumé clair de ce qui s'est passé, des pistes douces pour la suite — et jamais de reproche. Votre budget devient une habitude légère.",
  },
];

export default function HowItWorks() {
  return (
    <section className="section" id="comment-ca-marche">
      <div className="container">
        <Reveal>
          <p className="section-eyebrow">Comment ça marche</p>
          <h2>Trois habitudes simples, et votre budget tient.</h2>
        </Reveal>
        <div className="steps">
          {STEPS.map((s, i) => (
            <Reveal key={s.step} delay={i * 90}>
              <div className="step-card">
                <span className="step-number" aria-hidden="true">
                  {s.step}
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

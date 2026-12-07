import Reveal from "./Reveal";

const STEPS = [
  {
    step: "1",
    title: "Créez votre plan en 5 minutes",
    text: "Choisissez un modèle — Équilibre 50/30/20, Famille avec bébé, Budget serré — il se remplit tout seul à partir de vos revenus. Ajustez chaque ligne à votre vie, validez.",
  },
  {
    step: "2",
    title: "Notez vos dépenses en 3 secondes",
    text: "Trois taps, ou simplement la voix : « 15 euros boulangerie ». L'IA embarquée, sur votre téléphone, range tout à sa place — vous validez, c'est tout.",
  },
  {
    step: "3",
    title: "Le dimanche soir, un point calme",
    text: "Votre bilan de la semaine vous attend — dans l'app et en notification si vous le souhaitez. Des pistes douces tirées de vos vraies dépenses, jamais de reproches.",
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

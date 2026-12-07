import Reveal from "./Reveal";

const FEATURES = [
  {
    icon: "⚖️",
    title: "Modèles 50 / 30 / 20",
    text: "Pas de page blanche : un modèle pré-rempli (Équilibre 50/30/20, Famille avec bébé, Budget serré), calculé sur vos revenus réels. Chaque ligne reste ajustable — un plan vivant, pas un carcan.",
  },
  {
    icon: "🎙️",
    title: "Dépense à la voix",
    text: "Dites « 43 euros Carrefour courses » et c'est noté. L'intelligence embarquée extrait le montant, le commerçant et la catégorie — vous validez, c'est tout.",
  },
  {
    icon: "💬",
    title: "Un coach qui discute avec vous",
    text: "« Peut-on réduire les courses sans se priver ? » Votre coach connaît vos chiffres réels du mois et répond — en 2 minutes, sur votre téléphone, sans jargon.",
  },
  {
    icon: "🌱",
    title: "Des pistes qui apprennent",
    text: "Le coach observe votre rythme, vos fixes vs variables, votre épargne — et propose des pistes douces. Écartez-en une : elle ne revient pas pendant deux semaines.",
  },
  {
    icon: "🧭",
    title: "Reste à dépenser",
    text: "Le seul chiffre qui compte vraiment, visible dès l'ouverture : ce qu'il vous reste, par catégorie et pour le mois entier.",
  },
  {
    icon: "🌙",
    title: "Bilan mensuel doux",
    text: "Budget prévu vs réalité, fixe vs variable, top dépenses : tout est raconté simplement, sans tableur ni culpabilité. Et un résumé hebdo chaque dimanche.",
  },
];

export default function Features() {
  return (
    <section className="section section-tinted" id="fonctionnalites">
      <div className="container">
        <Reveal>
          <p className="section-eyebrow">Fonctionnalités</p>
          <h2>Tout ce qu'il faut, rien d'inutile.</h2>
          <p className="section-sub">
            Pas de tableur, pas de comptabilité, pas de connexion bancaire. Juste les outils qui
            rendent un budget familial vivant.
          </p>
        </Reveal>
        <div className="features">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 90}>
              <div className="feature-card">
                <span className="feature-icon" aria-hidden="true">
                  {f.icon}
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

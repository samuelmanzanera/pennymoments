import Reveal from "./Reveal";

const FEATURES = [
  {
    icon: "🎙️",
    title: "Dépense à la voix",
    text: "Dites « 43 euros Carrefour courses » et c'est noté. L'intelligence embarquée extrait le montant, le commerçant et la catégorie — vous validez, c'est tout.",
  },
  {
    icon: "🧭",
    title: "Reste à dépenser",
    text: "Le seul chiffre qui compte vraiment, visible dès l'ouverture : ce qu'il vous reste, par catégorie et pour le mois entier.",
  },
  {
    icon: "🗂️",
    title: "Budget par catégories",
    text: "Un plan clair et ajustable : logement, courses, bébé, loisirs… Modifiez une ligne en un tap quand la vie décide autrement.",
  },
  {
    icon: "🌙",
    title: "Bilan mensuel doux",
    text: "Budget prévu vs réalité, fixe vs variable, top dépenses : tout est raconté simplement, sans tableur ni culpabilité.",
  },
  {
    icon: "📅",
    title: "Calendrier familial",
    text: "Noël, la rentrée, les vacances : anticipez les grosses dépenses de l'année et placez de côté, mois après mois.",
  },
  {
    icon: "🌱",
    title: "Conseils qui respectent",
    text: "Chaque semaine, des pistes d'amélioration posées avec bienveillance. L'app vous accompagne, elle ne vous juge jamais.",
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

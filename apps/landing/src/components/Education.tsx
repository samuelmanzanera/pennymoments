import Reveal from "./Reveal";

const LESSONS = [
  {
    tag: "Leçon 1",
    title: "La règle 50 / 30 / 20",
    text: "50 % des revenus pour l'essentiel (logement, courses), 30 % pour les envies, 20 % pour l'avenir. Un point de repère simple pour construire votre plan.",
  },
  {
    tag: "Leçon 2",
    title: "Fixe vs variable",
    text: "Le loyer ne se négocie pas chaque mois ; les courses, oui. Savoir distinguer les deux change tout dans la façon d'ajuster un budget.",
  },
  {
    tag: "Leçon 3",
    title: "Le fonds d'urgence",
    text: "Commencez petit : un mois de dépenses essentielles, puis deux. C'est la meilleure protection contre le stress de fin de mois.",
  },
  {
    tag: "Leçon 4",
    title: "Parler budget à deux",
    text: "Un rendez-vous budget de 15 minutes par semaine, en couple : ce simple rituel désamorce 90 % des tensions d'argent.",
  },
];

export default function Education() {
  return (
    <section className="section" id="education">
      <div className="container">
        <Reveal>
          <p className="section-eyebrow">Éducation financière</p>
          <h2>Apprenez les réflexes qui changent tout.</h2>
          <p className="section-sub">
            PennyMoments ne se contente pas de compter : elle vous transmet, 5&nbsp;minutes par
            semaine, les bases d'un budget serein — en français clair, jamais en jargon bancaire.
          </p>
        </Reveal>
        <div className="lessons">
          {LESSONS.map((l, i) => (
            <Reveal key={l.tag} delay={(i % 2) * 90}>
              <div className="lesson-card">
                <span className="lesson-tag">{l.tag}</span>
                <h3>{l.title}</h3>
                <p>{l.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={120}>
          <p className="education-note">
            🎓 Les leçons arrivent directement dans l'app, au rythme d'une par semaine. Le premier
            mois est gratuit — de quoi tenir un budget complet et apprendre les fondamentaux.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

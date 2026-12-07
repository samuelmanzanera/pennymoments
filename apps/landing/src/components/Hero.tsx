import { StoreButtons } from "./Nav";
import PhoneMockup from "./PhoneMockup";
import Reveal from "./Reveal";

export default function Hero() {
  return (
    <section className="hero">
      <div className="container hero-inner">
        <div className="hero-copy">
          <Reveal>
            <span className="badge">
              <span aria-hidden="true">✨</span> Pensé pour les familles
            </span>
          </Reveal>
          <Reveal delay={60}>
            <h1>
              Le budget de votre famille, <em>enfin serein.</em>
            </h1>
          </Reveal>
          <Reveal delay={120}>
            <p className="hero-sub">
              Créez votre plan en <strong>5 minutes</strong> avec un modèle 50/30/20, notez une
              dépense en <strong>3 secondes</strong> — même à la voix — et apprenez les réflexes qui
              changent tout, avec un coach IA qui ne quitte pas votre téléphone. Sans jargon, sans
              tableur, sans banque connectée.
            </p>
          </Reveal>
          <Reveal delay={180}>
            <StoreButtons className="hero-cta" />
            <p className="hero-note">
              Gratuit le premier mois · Aucune carte bancaire · IA locale, rien ne quitte votre
              téléphone
            </p>
          </Reveal>
        </div>
        <Reveal delay={150} className="hero-visual">
          <PhoneMockup />
        </Reveal>
      </div>
    </section>
  );
}

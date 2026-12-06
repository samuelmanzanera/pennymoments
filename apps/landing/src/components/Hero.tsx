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
              PennyMoments accompagne votre foyer vers un budget sain : notez une dépense en
              3&nbsp;secondes, gardez un œil sur le <strong>reste à dépenser</strong>, et apprenez
              les réflexes qui changent tout — sans jargon, sans tableur, sans banque connectée.
            </p>
          </Reveal>
          <Reveal delay={180}>
            <StoreButtons className="hero-cta" />
            <p className="hero-note">
              Gratuit pour commencer · iPhone · Aucune carte bancaire requise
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

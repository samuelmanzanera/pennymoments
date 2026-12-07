import { StoreButtons } from "./Nav";
import Reveal from "./Reveal";

export default function FinalCta() {
  return (
    <section className="section">
      <div className="container">
        <Reveal>
          <div className="final-cta">
            <h2>Votre budget serein commence ce soir.</h2>
            <p>
              Choisissez un modèle, créez votre plan en 5 minutes sur le canapé — et laissez le
              reste venir doucement, une leçon et un dimanche à la fois.
            </p>
            <StoreButtons className="final-cta-buttons" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

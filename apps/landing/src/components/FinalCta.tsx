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
              Créez votre premier plan en 5 minutes, ce soir, sur le canapé. Et laissez le reste
              venir doucement.
            </p>
            <StoreButtons className="final-cta-buttons" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

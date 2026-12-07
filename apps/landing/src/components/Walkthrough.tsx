import Reveal from "./Reveal";
import { WizardScreen, VoiceScreen, ChatScreen, BilanScreen } from "./screens";
import type { ReactNode } from "react";

interface Moment {
  id: string;
  eyebrow: string;
  title: string;
  body: ReactNode;
  proof: string;
  screen: ReactNode;
}

const MOMENTS: Moment[] = [
  {
    id: "plan",
    eyebrow: "Étape 1 · Le plan",
    title: "Votre budget se construit en 5 minutes.",
    body: (
      <>
        Pas de page blanche : choisissez un modèle — <strong>Équilibre 50/30/20</strong>, Famille
        avec bébé, Budget serré — et il se remplit tout seul à partir de vos revenus. Envies,
        essentiels, avenir : chaque enveloppe est visible, chaque ligne reste la vôtre.
      </>
    ),
    proof: "Ajustable à tout moment, sans culpabilité.",
    screen: <WizardScreen />,
  },
  {
    id: "voix",
    eyebrow: "Étape 2 · Le quotidien",
    title: "Une dépense notée en 3 secondes, même les mains prises.",
    body: (
      <>
        « Ajoute 12,50 euros à la boulangerie » : la dictée extrait le montant, le commerçant, la
        catégorie et la date. Vous validez d'un tap. Le tour est joué —{" "}
        <strong>aucune connexion bancaire, aucune donnée envoyée</strong> : tout est reconnu sur
        votre téléphone.
      </>
    ),
    proof: "Trois taps manuels, une phrase à la voix.",
    screen: <VoiceScreen />,
  },
  {
    id: "coach",
    eyebrow: "Étape 3 · Le coach",
    title: "Posez-lui vos questions. Il connaît vos chiffres.",
    body: (
      <>
        « Peut-on sortir ce mois-ci sans casser le budget ? » Le coach répond avec vos montants
        réels, en deux minutes, sans jargon. Et il <strong>propose, jamais n'impose</strong> :
        écarter une piste la met en pause deux semaines — pas de reproche, pas de nudge insistant.
      </>
    ),
    proof: "IA locale : vos conversations ne quittent jamais l'appareil.",
    screen: <ChatScreen />,
  },
  {
    id: "dimanche",
    eyebrow: "Étape 4 · Le rituel",
    title: "Chaque dimanche soir, un point calme.",
    body: (
      <>
        Votre bilan de la semaine s'affiche — dans l'app et en notification si vous le souhaitez.
        Reste à dépenser, pistes douces, et la leçon de la semaine :{" "}
        <strong>15 minutes le dimanche, et le mois suivant se pilote tout seul.</strong>
      </>
    ),
    proof: "8 leçons, une par semaine, avec mini-quiz.",
    screen: <BilanScreen />,
  },
];

function WalkRow({ moment, index }: { moment: Moment; index: number }) {
  const reversed = index % 2 === 1;
  return (
    <div className={`walk-row ${reversed ? "walk-row-reversed" : ""}`} id={moment.id}>
      <Reveal className="walk-visual">{moment.screen}</Reveal>
      <Reveal delay={90} className="walk-copy">
        <p className="section-eyebrow">{moment.eyebrow}</p>
        <h2>{moment.title}</h2>
        <p className="walk-body">{moment.body}</p>
        <p className="walk-proof">
          <span aria-hidden="true">✓</span> {moment.proof}
        </p>
      </Reveal>
    </div>
  );
}

export default function Walkthrough() {
  return (
    <section className="section walkthrough" id="apercu">
      <div className="container">
        <Reveal>
          <p className="section-eyebrow">L'app en vrai</p>
          <h2>Quatre moments, et le budget tient.</h2>
          <p className="section-sub">
            Pas de captures d'écran truquées : voici comment PennyMoments s'utilise, du premier plan
            au rituel du dimanche.
          </p>
        </Reveal>
        <div className="walk-rows">
          {MOMENTS.map((m, i) => (
            <WalkRow key={m.id} moment={m} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

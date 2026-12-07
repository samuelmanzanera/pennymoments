import Reveal from "./Reveal";

const FAQ_ITEMS = [
  {
    q: "L'IA sait-elle tout sur moi ?",
    a: "Non — et c'est voulu. L'intelligence de PennyMoments tourne entièrement sur votre téléphone : la dictée vocale, le coach et ses suggestions fonctionnent sans envoyer vos données sur un serveur. Et surtout : l'IA propose, vous décidez. Écarter une piste la met simplement en pause deux semaines.",
  },
  {
    q: "Puis-je essayer sans créer de compte ?",
    a: "Oui. PennyMoments est local-first : l'application fonctionne entièrement sans compte, vos données restant sur votre appareil. Un compte ne sert qu'à la synchronisation entre membres de la famille — vous pouvez l'ajouter plus tard, sans rien changer d'autre.",
  },
  {
    q: "Est-ce que PennyMoments se connecte à ma banque ?",
    a: "Non, et c'est volontaire. Aucun accès à vos comptes, aucune donnée bancaire. Vous notez vos dépenses vous-même (en 3 secondes ou à la voix) : c'est ce petit geste qui entretient votre conscience de dépense, là où l'automatisation totale vous rend aveugle.",
  },
  {
    q: "Où sont stockées mes données ?",
    a: "Sur votre téléphone. Vos budgets et dépenses restent sur votre appareil — nous ne les revendons pas, nous ne les analysons pas. Une synchronisation sécurisée entre membres de la famille est prévue, opt-in et chiffrée.",
  },
  {
    q: "Combien ça coûte ?",
    a: "Le premier mois est gratuit et complet, sans carte bancaire. Ensuite, un abonnement unique par famille couvre tout : budgets illimités, bilan mensuel, leçons d'éducation financière. Nous avons voulu un prix juste — moins qu'une pizza par mois.",
  },
  {
    q: "Est-ce que mon conjoint peut l'utiliser avec moi ?",
    a: "Oui. Aujourd'hui vous pouvez tenir le même plan et passer le téléphone à qui veut noter une dépense. Le partage de compte en temps réel entre partenaires est la prochaine grande étape de la feuille de route.",
  },
  {
    q: "Est-ce disponible sur Android ?",
    a: "L'app est actuellement disponible sur iPhone. La version Android arrive — laissez-nous votre email dans l'app pour être prévenu dès sa sortie.",
  },
  {
    q: "Je ne suis pas doué·e avec l'argent, est-ce fait pour moi ?",
    a: "C'est exactement pour vous. Aucun jargon, aucune feuille de calcul : l'app vous propose un premier plan, remplit 80 % du travail et vous apprend les bases au fil des semaines. Si vous savez dire « 15 euros boulangerie », vous savez utiliser PennyMoments.",
  },
];

export default function Faq() {
  return (
    <section className="section" id="faq">
      <div className="container container-narrow">
        <Reveal>
          <p className="section-eyebrow">FAQ</p>
          <h2>Vos questions, sans détour.</h2>
        </Reveal>
        <div className="faq-list">
          {FAQ_ITEMS.map((item, i) => (
            <Reveal key={item.q} delay={Math.min(i, 2) * 60}>
              <details className="faq-item">
                <summary>
                  {item.q}
                  <span className="faq-chevron" aria-hidden="true">
                    ⌄
                  </span>
                </summary>
                <p>{item.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

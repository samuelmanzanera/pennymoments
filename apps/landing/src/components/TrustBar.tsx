const TRUST_ITEMS = [
  {
    icon: "⚖️",
    title: "Plan prêt en 5 minutes",
    text: "Modèles 50/30/20, calculés sur vos revenus.",
  },
  {
    icon: "🤖",
    title: "IA sur votre téléphone",
    text: "Coach et dictée : rien ne quitte l'appareil.",
  },
  { icon: "🔒", title: "Sans banque connectée", text: "Aucun accès à vos comptes, jamais." },
  { icon: "💳", title: "Gratuit le 1er mois", text: "Sans carte bancaire, sans engagement." },
];

export default function TrustBar() {
  return (
    <section className="trust" aria-label="Nos garanties">
      <div className="container trust-inner">
        {TRUST_ITEMS.map((item) => (
          <div key={item.title} className="trust-item">
            <span className="trust-icon" aria-hidden="true">
              {item.icon}
            </span>
            <div>
              <p className="trust-title">{item.title}</p>
              <p className="trust-text">{item.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

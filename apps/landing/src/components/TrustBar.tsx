const TRUST_ITEMS = [
  { icon: "🔒", title: "Sans banque connectée", text: "Aucun accès à vos comptes, jamais." },
  { icon: "📱", title: "Données sur votre téléphone", text: "Vos dépenses restent chez vous." },
  { icon: "💳", title: "Gratuit pour commencer", text: "Sans carte bancaire, sans engagement." },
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

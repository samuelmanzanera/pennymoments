/**
 * A pure-CSS mockup of the PennyMoments dashboard — the app's real
 * "Mindful Budget" design system (sand canvas, forest primary, Fraunces),
 * so visitors recognize the app the moment they open it.
 */
export default function PhoneMockup() {
  const categories = [
    { name: "Courses", spent: 312, planned: 450, tone: "var(--primary)" },
    { name: "Bébé", spent: 128, planned: 200, tone: "var(--warning)" },
    { name: "Transport", spent: 86, planned: 150, tone: "var(--success)" },
  ];

  return (
    <div className="phone" role="img" aria-label="Aperçu de l'application PennyMoments">
      <div className="phone-notch" aria-hidden="true" />
      <div className="phone-screen">
        <div className="phone-greeting">
          <div>
            <p className="phone-hello">Bonjour Camille</p>
            <p className="phone-date">Décembre 2026</p>
          </div>
          <span className="phone-avatar" aria-hidden="true">
            C
          </span>
        </div>

        <div className="phone-hero-card">
          <p className="phone-hero-label">Reste à dépenser</p>
          <p className="phone-hero-amount">412 €</p>
          <div className="phone-progress">
            <span className="phone-progress-fill" style={{ width: "78%" }} />
          </div>
          <p className="phone-hero-sub">sur 1 890 € prévus · 68 % du mois écoulé</p>
        </div>

        <div className="phone-categories">
          {categories.map((c) => {
            const pct = Math.round((c.spent / c.planned) * 100);
            return (
              <div key={c.name} className="phone-category">
                <div className="phone-category-head">
                  <span className="phone-category-name">{c.name}</span>
                  <span className="phone-category-values">
                    {c.spent} <em>/ {c.planned} €</em>
                  </span>
                </div>
                <div className="phone-progress phone-progress-sm">
                  <span
                    className="phone-progress-fill"
                    style={{ width: `${pct}%`, background: c.tone }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="phone-tip">
          <span className="phone-tip-icon" aria-hidden="true">
            ☕
          </span>
          <p>
            <strong>Piste douce :</strong> 12 € économisés en pauses café cette semaine — de quoi
            avancer sur le fonds d'urgence.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Mini app screens — pure-CSS previews of the real PennyMoments moments,
 * using the app's Mindful Budget tokens. No image assets: they load
 * instantly and never go stale.
 */

export function MiniPhone({ children }: { children: React.ReactNode }) {
  return (
    <div className="phone phone-mini" aria-hidden="true">
      <div className="phone-notch" />
      <div className="phone-screen phone-screen-mini">{children}</div>
    </div>
  );
}

/** Step 1 — budget creation wizard (template + amounts). */
export function WizardScreen() {
  const rows = [
    { name: "Logement", amount: "490", role: "essentiel" },
    { name: "Courses", amount: "320", role: "essentiel" },
    { name: "Épargne de précaution", amount: "245", role: "avenir" },
  ];
  return (
    <MiniPhone>
      <div className="ms-header">
        <span className="ms-kicker">Nouveau budget</span>
        <span className="ms-title">Décembre</span>
      </div>
      <div className="ms-chip-row">
        <span className="ms-chip ms-chip-active">⚖️ Équilibre 50/30/20</span>
        <span className="ms-chip">👶 Famille</span>
        <span className="ms-chip">🌱 Serré</span>
      </div>
      <div className="ms-income">
        <span>Revenus du mois</span>
        <strong>2 450 €</strong>
      </div>
      <div className="ms-roles">
        <div className="ms-role">
          <span>Essentiels</span>
          <strong>1 225 €</strong>
        </div>
        <div className="ms-role">
          <span>Envies</span>
          <strong>735 €</strong>
        </div>
        <div className="ms-role">
          <span>Avenir</span>
          <strong>490 €</strong>
        </div>
      </div>
      <div className="ms-card">
        {rows.map((r) => (
          <div key={r.name} className="ms-row">
            <span className="ms-row-name">{r.name}</span>
            <span className="ms-row-amount">
              {r.amount} <em>€</em>
            </span>
          </div>
        ))}
        <div className="ms-progress">
          <span style={{ width: "100%" }} />
        </div>
        <p className="ms-hint">Tout votre revenu est réparti. Parfait.</p>
      </div>
      <div className="ms-cta">Créer mon budget</div>
    </MiniPhone>
  );
}

/** Step 2 — voice expense, parsed in 3 seconds. */
export function VoiceScreen() {
  return (
    <MiniPhone>
      <div className="ms-header">
        <span className="ms-kicker">Ajouter</span>
        <span className="ms-title">À la voix</span>
      </div>
      <div className="ms-mic-wrap">
        <div className="ms-mic">
          <span className="ms-mic-dot ms-mic-dot-1" />
          <span className="ms-mic-dot ms-mic-dot-2" />
          <span className="ms-mic-dot ms-mic-dot-3" />
        </div>
        <p className="ms-sentence">« Ajoute 12,50 euros à la boulangerie »</p>
      </div>
      <div className="ms-card">
        <div className="ms-row">
          <span className="ms-row-name">Montant</span>
          <span className="ms-row-amount">
            12,50 <em>€</em>
          </span>
        </div>
        <div className="ms-row">
          <span className="ms-row-name">Commerçant</span>
          <span className="ms-row-amount ms-row-plain">Boulangerie</span>
        </div>
        <div className="ms-row">
          <span className="ms-row-name">Catégorie</span>
          <span className="ms-row-chip">Courses</span>
        </div>
        <div className="ms-row">
          <span className="ms-row-name">Date</span>
          <span className="ms-row-amount ms-row-plain">Aujourd'hui</span>
        </div>
      </div>
      <div className="ms-cta">Valider la dépense</div>
      <p className="ms-footnote">Reconnu sur votre téléphone, en 3 secondes.</p>
    </MiniPhone>
  );
}

/** Step 3 — the coach chat, grounded in real numbers. */
export function ChatScreen() {
  return (
    <MiniPhone>
      <div className="ms-header">
        <span className="ms-kicker">Votre coach</span>
        <span className="ms-title">Discuter</span>
      </div>
      <div className="ms-bubble ms-bubble-user">
        On peut sortir ce mois-ci sans casser le budget ?
      </div>
      <div className="ms-bubble ms-bubble-coach">
        Oui — il vous reste <strong>180 €</strong> à dépenser. Une sortie en famille autour de 40 €
        rentre largement. Envie d'une idée ?
      </div>
      <div className="ms-bubble ms-bubble-coach">
        Et si le plaisir durait : « Loisirs » a encore <strong>90 €</strong> sur son enveloppe.
      </div>
      <div className="ms-cta ms-cta-secondary">Discuter avec votre coach</div>
      <p className="ms-footnote">Vos chiffres réels, sur votre téléphone.</p>
    </MiniPhone>
  );
}

/** Step 4 — Sunday bilan + suggestions + lesson. */
export function BilanScreen() {
  return (
    <MiniPhone>
      <div className="ms-header">
        <span className="ms-kicker">Bilan IA</span>
        <span className="ms-title">Cette semaine</span>
      </div>
      <div className="ms-hero">
        <span className="ms-hero-label">Reste à dépenser</span>
        <span className="ms-hero-amount">412 €</span>
        <div className="ms-progress">
          <span style={{ width: "78%" }} />
        </div>
      </div>
      <div className="ms-card">
        <div className="ms-suggestion">
          <div>
            <strong>« Courses » dépasse son plan</strong>
            <p>Un petit rattrapage suffit — ajustez la ligne en douceur.</p>
          </div>
          <span className="ms-close">×</span>
        </div>
        <div className="ms-suggestion">
          <div>
            <strong>145 € n'ont pas trouvé preneur</strong>
            <p>Réservez-les sur l'épargne : payer soi d'abord, en douceur.</p>
          </div>
          <span className="ms-close">×</span>
        </div>
      </div>
      <div className="ms-lesson">
        <span>⚖️</span>
        <div>
          <strong>Leçon de la semaine</strong>
          <p>La règle 50 / 30 / 20 · 5 min</p>
        </div>
      </div>
    </MiniPhone>
  );
}

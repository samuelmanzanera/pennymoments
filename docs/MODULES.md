# Modules — Éducation financière, Modèles de budget, Coach agentic

Three product modules that turn PennyMoments from a tracker into a companion.
All of them are **local-first**: pure TypeScript in `packages/shared`, UI in
`apps/mobile`, no server round-trip, no data leaving the phone.

```
packages/shared/src/
├── budget-templates.ts   # pre-defined plans (50/30/20, famille, serré)
├── education.ts          # lesson content + weekly rotation helpers
├── coach.ts              # signals → suggestions → feedback loop
└── index.ts              # AppData gains coach_feedback + education_progress

apps/mobile/src/app/
├── budget-wizard.tsx     # 3-step wizard: template → amounts → review
├── lessons.tsx           # program list + "leçon de la semaine"
├── lessons/[id].tsx      # lesson detail + mini-quiz + completion
└── (tabs)/insights.tsx   # coach suggestion cards + lesson entry point
```

## 1. Financial education module

**Goal**: deliver the promise of the landing page ("les bases d'un budget
serein, 5 minutes par semaine") inside the app.

- 8 curated French lessons (`LESSONS`), each with sections, a one-line
  takeaway ("À retenir") and most with a mini-quiz (choices, inline reveal —
  no shaming, the correct answer is highlighted).
- **Weekly cadence**: `currentLessonIndex(completed)` highlights the first
  uncompleted lesson; once all are done, it rotates by ISO week
  (`weekLessonIndex`). No streaks, no notifications pressure.
- **Progress**: `AppData.education_progress.completed` (lesson ids), persisted
  with the rest of the store. "Marquer comme terminée" appends and pops back.
- **Surfaces**: dedicated screens (`/lessons`, `/lessons/[id]`), a
  "Leçon de la semaine" card in the Bilan IA tab, and a coach nudge
  (kind `lesson`, lowest priority) for discoverability.

Extension path: richer content (longer chapters, illustrations), completion
rewards, and eventually lesson suggestions tied to the user's real signals
(e.g. first fixed-share > 60 % unlocks the "Fixe vs variable" lesson).

## 2. Budget templates + wizard

**Goal**: replace the "use our suggested categories" dead-end with a real
guided first-run — the #1 moment where users drop off.

- `BUDGET_TEMPLATES`: three share-based plans (shares always sum to 100 %):
  - **Équilibre 50/30/20** — the classic split, every category tagged with its
    50/30/20 envelope (`role: essentiel | envie | avenir`)
  - **Famille avec bébé** — bébé + imprévus lines, tighter "envies"
  - **Budget serré** — one-income households, small but regular épargne
- `buildTemplateCategories(template, monthlyIncome)` converts shares to
  amounts (rounded to 5 €) — computed from the **real** month revenue when
  available, editable otherwise.
- **Wizard** (`/budget-wizard`), 3 steps:
  1. _Choose a model_ — template cards (or "Partir de zéro")
  2. _Adjust_ — income input (pre-filled from revenues), editable amount rows
     grouped by envelope, live "reste à répartir" bar (green when 0, red when
     over income), 50/30/20 mini-summary
  3. _Review_ — hero total, sorted lines, confirm →
     `createBudgetFromTemplate()` → back to the Budget tab
- Every category keeps its `role` + `fixed` hint from the template so the
  coach can reason about fixed vs variable later.

Extension path: personal templates ("duplicate last month"), couples
compromise mode (each partner marks their non-negotiables), and a
"budget de l'année prochaine" projection.

## 3. Agentic coach

**Goal**: the embedded LLM should feel like a companion that _knows_ the
family's habits — but the product rule stays: **the AI suggests, the user
decides**. No automatic actions, ever.

The agent loop:

```
observe  →  signals            (pure math, every render)
         →  candidate suggestions
         →  [phase 2] local LLM tone/writing pass
         →  suggestion cards (user sees them in Bilan IA)
         →  feedback (dismiss → 14-day pause)  →  adapt
```

### Signals (deterministic, `coach.ts`)

| Signal        | Trigger                               | Suggestion                                                         |
| ------------- | ------------------------------------- | ------------------------------------------------------------------ |
| `start`       | no budget this month                  | wizard CTA (priority 1)                                            |
| `balance`     | spent > income                        | gentle triage: envies now, fixes later                             |
| `overrun`     | category over its plan                | adjust the plan or a soft catch-up                                 |
| `drift`       | spend pace > 1.3× month progress      | heads-up, non-urgent (priority 3)                                  |
| `savings`     | money left over + savings line exists | "payer soi d'abord" transfer tip (≈10 % income, 5 €-rounded)       |
| `emergency`   | no savings line at all                | propose "Épargne de précaution" with a computed 10 %-income target |
| `fixed-share` | fixed > 60 % of spending              | annual renegotiation guidance (priority 4)                         |
| `lesson`      | always (lowest priority)              | weekly lesson nudge                                                |

Suggestions carry a **stable id** (kind + subject) and a priority (1–5); the
UI shows at most 4, sorted. `isDismissed()` implements the feedback loop:
dismissed → hidden for 14 days (`AppData.coach_feedback`), then re-proposed
if still relevant. Dismissing is one tap, never a guilt screen.

### Where the LLM comes in — implemented

`apps/mobile/src/lib/coach/` mirrors the voice-engine facade pattern:

```
prompt.ts          # pure: context facts, prompt builder, strict validator
engine.ts          # facade (Metro resolves native/web)
engine.native.ts   # llama.rn via the voice engine's chat() — on-device
engine.web.ts      # heuristic passthrough
```

- **Model reuse**: the coach speaks through the same local GGUF model
  (Qwen3 family, see `lib/voice/types.ts`) as voice expenses — a generic
  `chat()` was added to the `VoiceEngine`. The coach **never downloads** a
  model on its own: enhancement runs only if the user already downloaded one
  for voice; otherwise the heuristic output is used as-is.
- **Structured prompt**: contains only facts the heuristics already produced
  (amounts, category names, lesson progress) — never asks the model to compute.
- **Strict validation** (`applyCoachResponse`): the response must cover every
  original id; each rewritten field is checked field-by-field so every euro
  amount survives verbatim (multiset comparison, separator-tolerant). Any
  drift → the heuristic text wins. Unknown ids are dropped, never invented.
- **UI contract**: the heuristic list renders immediately; the polish pass is
  async and never blocks; when it lands, the list gains a subtle
  "Formulé localement sur votre téléphone." note.

### Hard product rules

- No automated decisions, no auto-categorization without confirmation, no
  investment/product advice — same guardrails as the original spec.
- Every suggestion must be actionable in ≤ 2 taps (most carry an `action`
  deep-link: `/budget-wizard`, `/(tabs)/budget`, `/lessons`).
- Deterministic fallback is always valid output; the LLM is an enhancement,
  not a dependency.

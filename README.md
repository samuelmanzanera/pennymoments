# PennyMoments

> Le compagnon budget des familles — a mindful family budgeting companion, in French.

PennyMoments helps families build a calm, healthy budget: note an expense in 3 seconds (or by voice), keep an eye on what you can actually still spend, and learn the financial reflexes that change everything — no jargon, no spreadsheets, no bank connection.

The project is a **pnpm monorepo** with two apps and a shared domain package:

| Location             | What it is                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `apps/mobile`        | **PennyMoments** — the React Native (Expo) iOS app for families                                                           |
| `apps/landing`       | **pennymoments.com** — French, conversion-first landing page (Vite + React), also serves the passkey `.well-known/` files |
| `packages/shared`    | Shared TypeScript domain logic: types, money formatting, budget math, seed data                                           |
| `supabase/`          | Supabase project config (auth incl. **passkeys**, project linkage)                                                        |
| `.github/workflows/` | CI: auto-deploys the landing page to GitHub Pages                                                                         |

## Product philosophy

- **Awareness over automation** — the app is semi-manual on purpose: a small daily gesture (noting an expense) keeps you conscious of your spending, where full automation makes you blind.
- **A financial companion, not a bank** — no bank connection ever, no accounting workflow, no financial advice. Data stays on your phone.
- **Gentle by design** — weekly "pistes douces" (soft suggestions) instead of judgments; weekly financial-education lessons in plain French.
- **Family-first** — built for couples and young parents managing a household budget.

## The mobile app

Faithful mobile port of the original web app — same French UI and the same
**Mindful Budget** design system: warm sand canvas `#FAF8F3`, deep forest
primary `#2E5A4B`, Fraunces display serif + Inter body.

Screens:

- **Accueil** — "Reste à dépenser" hero card with progress, quick actions, category bars, recent expenses, mindfulness tip
- **Budget** — planned total, available budget, editable categories, add-category form, first-run suggestions
- **Ajouter** (center ＋) — big amount field, category chips, merchant, date, note, recurring switch
- **Voix** — say « 15 euros boulangerie » : on-device transcription (whisper.cpp) + local LLM (llama.rn) extract amount, merchant, category, date → editable confirmation
- **Revenus** — monthly income hero, add form, by-category totals, history
- **Calendrier** — annual view by month, plan an expense on any month
- **Bilan mois** — health banner, budget vs réalité, fixe vs variable, top dépenses
- **Bilan IA** — weekly summary + "pistes douces", generated on-device
- **Paramètres** — profile, data management, destructive zone

Storage is **local-first** (AsyncStorage), seeded with a suggested budget and
friendly demo data. Auth (passkey via `pennymoments.com` / magic link) and
Supabase sync are wired in `src/lib/`.

## The landing page

Single conversion-led page in French, aimed at families: hero with a pure-CSS
phone mockup of the dashboard, trust bar, how-it-works, features, a financial-education
section (4 mini-lessons), testimonials, FAQ and App Store CTAs. It reuses the
same design system so the site → app transition feels seamless. Its deployment
also hosts the passkey domain binding (`/.well-known/`), replacing the old
`webhost/` folder.

## Getting started

Prerequisites: **Node 22+** and **pnpm** (`corepack enable` or
`npm i -g pnpm`).

```sh
pnpm install            # once, at the repo root
```

### Mobile app

```sh
pnpm mobile             # dev server — scan the QR code with Expo Go (iOS/Android)
pnpm mobile:web         # run in a browser instead: http://localhost:8081
pnpm mobile:ios         # native build via Xcode (dev build, needs macOS)
```

> No Xcode or Android Studio needed to try it — Expo Go covers both.
> Voice expenses need a development build (native modules): `pnpm mobile:ios`.

### Landing page

```sh
pnpm landing            # dev server: http://localhost:5173
pnpm landing:build      # typecheck + production build → apps/landing/dist
```

### Quality checks

```sh
pnpm typecheck          # tsc --noEmit for mobile + landing
pnpm lint               # expo lint (mobile)
pnpm format             # prettier, whole repo
```

## Environment

`.env` (untracked) holds the Supabase URL and **publishable** (public) keys:

```
SUPABASE_URL="https://<project-ref>.supabase.co"
SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
EXPO_PUBLIC_SUPABASE_URL="https://<project-ref>.supabase.co"   # inlined into the mobile bundle
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
```

Passkeys are configured for the RP ID `pennymoments.com` in
`supabase/config.toml` and in the Supabase dashboard.

## Deployment

### Landing page → GitHub Pages (pennymoments.com)

`.github/workflows/deploy-landing.yml` builds and deploys `apps/landing/dist`
on every push to `main` touching `apps/landing/**` (or manually, via
_Run workflow_).

One-time setup: repo **Settings → Pages → Source: "GitHub Actions"**, then
**Custom domain `pennymoments.com`**, plus DNS at the registrar:
`A` records on the apex to `185.199.108.153` / `109` / `110` / `111` (+ the
`AAAA` set), and a `www` → `samuelmanzanera.github.io` CNAME. Enable
**Enforce HTTPS** once the certificate is issued. Full details — including the
passkey files and the values to fill before going live — in
[`apps/landing/README.md`](apps/landing/README.md).

### Mobile app → TestFlight / App Store

Builds with EAS (`eas build`, `eas submit`) — see
[`apps/mobile/AGENTS.md`](apps/mobile/AGENTS.md) for the Expo-specific
workflows and commands.

## Roadmap

- [x] Mobile app (MVP, local-first, voice expenses on-device)
- [x] Landing page + passkey domain
- [x] Budget templates & creation wizard (50/30/20…), financial-education lessons, agentic coach v1 ([docs/MODULES.md](docs/MODULES.md))
- [x] Coach phase 2: local-LLM tone personalization of suggestions (strict amount validation)
- [ ] App Store release, real store URLs on the landing page
- [ ] Android version (assetlinks.json already in place)
- [ ] Shared family accounts & real-time sync (Supabase)
- [ ] Savings goals, subscription tracking
- [ ] Weekly financial-education lessons, delivered in-app (extended program)

## Documentation

| Doc                                                | Content                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------ |
| [`apps/mobile/AGENTS.md`](apps/mobile/AGENTS.md)   | Expo conventions, commands, EAS builds                                   |
| [`apps/landing/README.md`](apps/landing/README.md) | Landing page, passkey `.well-known/`, GitHub Pages setup                 |
| [`docs/MODULES.md`](docs/MODULES.md)               | Architecture: education module, budget templates & wizard, agentic coach |
| [`docs/PRODUCT.md`](docs/PRODUCT.md)               | The original product spec (the founding prompt, kept for context)        |

---

_This project started as a Lovable-built web app ("Mindful Budget") and is now
a standalone monorepo. The original spec lives in
[`docs/PRODUCT.md`](docs/PRODUCT.md)._

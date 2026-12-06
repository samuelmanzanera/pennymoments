# Family Coin Companion

This repository is a **pnpm monorepo**:

| Location | What it is |
| --- | --- |
| repo root | pnpm workspace root (Supabase CLI, scripts) |
| `apps/mobile` | **PennyMoments** — the React Native (Expo) app for families, with required auth (passkey / magic link) |
| `apps/landing` | **pennymoments.com landing page** — French, conversion-first one-pager (Vite + React) |
| `packages/shared` | Shared TypeScript domain logic (types, money formatting, budget math) |

## PennyMoments mobile app

The React Native app is a **faithful mobile port of the web app** — same French UI, same "Mindful Budget" design system (warm sand background, deep forest primary, Fraunces display serif, Inter body), same layout and features:

- **Accueil** — hero "Reste à dépenser" card with progress, quick-actions grid, categories with progress bars, recent expenses, mindfulness tip.
- **Budget** — total planifié, budget disponible (revenus du mois), editable category rows, add-category form, suggestions on first run.
- **Ajouter** (center ＋ button) — big amount field, category chips, merchant, date picker, note, recurring switch.
- **Revenus** — monthly income hero, add form with source/category chips, by-category totals, history.
- **Calendrier** — annual view by month, add an expense to any month.
- **Bilan mois** — health banner, key figures, budget vs réalité, fixe vs variable, top dépenses.
- **Bilan IA** — weekly summary + "Pistes douces" recommendations (generated locally on device; the web app calls its AI backend).
- **Paramètres** — profile name, data management, destructive zone with "SUPPRIMER" confirmation.

Everything is stored locally on the device (AsyncStorage) — no account needed yet. Seeded with the web app's suggested budget and friendly demo data.

### Run it locally

```sh
pnpm install            # once, at the repo root

# In a browser (no phone needed):
pnpm mobile:web         # opens http://localhost:8081

# On a real device with Expo Go:
pnpm mobile             # scan the QR code with Expo Go (iOS/Android)
```

Other useful commands:

```sh
pnpm --filter @pennymoments/mobile typecheck   # tsc --noEmit
pnpm --filter @pennymoments/mobile lint        # expo lint
```

### Notes

- Expo SDK 58, expo-router, React Native 0.88. No Xcode/Android Studio needed to try it — Expo Go covers both.
- Shared logic (money formatting `1 234 €`, month queries, weekly insight heuristic, seed data) lives in `packages/shared` and is reused by both apps.
- Differences from the web app: no Supabase auth yet (local-first; the account/password sections of web settings are replaced by local data management), and the weekly insight is generated on-device instead of by the server-side AI. Data sync with the web app's Supabase backend is the natural next step.
- The legacy web app at the root still runs as before: `npm run dev`.

---

## Landing page (`apps/landing`)

The marketing site for the mobile app, in French, aimed at families who want a
calm, healthy budget — with a light financial-education angle. Built with
**Vite + React + TypeScript**, as a single conversion-led page: hero with a
pure-CSS phone mockup of the app, trust bar, 3-step "how it works", features,
financial-education lessons, testimonials, FAQ and App Store CTAs throughout.

It reuses the app's **Mindful Budget** design system (warm sand `#FAF8F3`,
deep forest `#2E5A4B`, Fraunces display + Inter body) so the site → app
transition feels seamless.

```sh
pnpm landing           # dev server (http://localhost:5173)
pnpm landing:build     # typecheck + production build in apps/landing/dist
```

Before going live, replace the placeholder store URLs in
`apps/landing/src/config.ts` (App Store link; Google Play renders as "Bientôt"
until the Android app ships). See `apps/landing/README.md` for the passkey
`.well-known/` files and the GitHub Pages deployment — the landing
deployment now also serves the passkey domain binding (it replaces the
former `webhost/` folder).

### Deploy to GitHub Pages

`.github/workflows/deploy-landing.yml` builds and deploys the landing page to
GitHub Pages on every push to `main` touching `apps/landing/**` (or manually,
via *Run workflow*). One-time setup:

1. Repo **Settings → Pages → Source: "GitHub Actions"**.
2. Same page → **Custom domain: `pennymoments.com`** (GitHub verifies it via
   the `CNAME` file included in the build).
3. At your DNS provider, point the domain to the Pages server — for the apex
   domain, `A` records to `185.199.108.153`, `185.199.109.153`,
   `185.199.110.153`, `185.199.111.153` (and/or `AAAA` to
   `2606:50c0:8000::153` … `8003`), plus a `www` → `pennymoments.com` CNAME.
4. Once verified, enable **Enforce HTTPS**.

The Vite `base` stays at `/` (domain root) thanks to the `CNAME` file
(`apps/landing/public/CNAME`). If you ever revert to project pages
(`samuelmanzanera.github.io/family-coin-companion`), set
`VITE_BASE=/family-coin-companion/` in the workflow build step instead.

---

# Original web app documentation

Build a Production-Ready MVP: AI-Assisted Family Budgeting App

You are a Senior SaaS Architect, Product Manager, UX Designer, and Full-Stack Engineer.

Your goal is to help me design and build an MVP for a family budgeting application.

Do not generate a generic budgeting app.

The unique value proposition is:

AI-assisted budgeting that maintains financial awareness through intentional user interaction.

The app should be semi-manual and semi-automated.

Users should remain conscious of their spending habits instead of relying entirely on automation.

Product Name

Temporary name:

Mindful Budget

Target Users

Primary users:

Stay-at-home mothers

Young parents

Families

People managing household expenses

User profile:

Limited time

Not financially expert

Wants simplicity

Wants awareness, not accounting

Mobile-first behavior

Core Product Philosophy

The app must balance:

Convenience

Awareness

Avoid:

Full automation

Banking complexity

Accounting workflows

The app should feel like:

"A financial companion for families."

MVP Scope

Only implement the most essential features.

Do not overbuild.

Authentication

Users can:

Sign up

Sign in

Reset password

Authentication methods:

Email

Google

Apple

Main Dashboard

Display:

Monthly Budget

Total planned budget

Total spent

Remaining amount

Visual Progress

Progress bars

Category summaries

Quick Actions

Add expense

Voice expense

Scan receipt

Weekly Overview

Spending trend

Categories over budget

Budget Planning Module

Users can:

Create monthly budgets.

Example:

Housing: €1000
Groceries: €500
Baby: €200
Transport: €150
Health: €100

Features:

Create category

Edit category

Delete category

Set monthly target

Expense Tracking Module

Users can add expenses manually.

Fields:

Amount

Category

Merchant

Date

Notes

Required UX:

Maximum 3 taps.

Fast entry is critical.

Voice Expense Feature

User speaks:

"15 euros bakery"

or

"43 euros Carrefour groceries"

AI extracts:

Amount

Merchant

Category

Show confirmation screen before saving.

> **Status (2026-12): implemented in the mobile app (`/voice`).** On-device
> pipeline: push-to-talk → whisper.cpp transcription (fr) → local GGUF LLM
> (llama.rn) extracts amount / merchant / category (existing or new) /
> date / recurrence / note → editable confirmation screen saves the expense
> with `source: "voice"`. Models download once inside the app; web gets a
> typed-sentence fallback using the rules parser.

Receipt Scanning Feature

Upload photo.

Process:

OCR extraction.

Extract:

Store name

Date

Total amount

Suggest category.

User validates.

Then save.

Weekly Reflection Feature

Every week generate:

Summary:

Total spent

Budget remaining

Top categories

Insights:

Examples:

"You spent 18% more on groceries this week."

"Baby expenses increased compared to last week."

Keep insights simple.

Avoid financial jargon.

AI Assistant

Create a lightweight AI coach.

Functions:

Categorization

Weekly summaries

Spending insights

Budget awareness reminders

Do NOT:

Predict investments

Give financial advice

Make automatic decisions

The AI acts as an assistant, not a manager.

Database Design

Create entities for:

Users

id

email

name

avatar

Budgets

id

user_id

month

year

total_budget

BudgetCategories

id

budget_id

name

planned_amount

Expenses

id

user_id

category_id

amount

merchant

date

notes

source (manual, voice, receipt)

Receipts

id

user_id

image_url

extracted_data

AIInsights

id

user_id

week

summary

recommendations

User Flow

First Login

Welcome

Create first budget

Create categories

Add first expense

View dashboard

Daily Flow

Open app

Add expense in less than 5 seconds

See updated budget status

Weekly Flow

Review weekly spending

Read AI summary

Adjust upcoming budget

UI Design

Style:

Calm

Minimal

Premium

Family-focused

Inspiration:

Apple

Notion

Headspace

Avoid:

Spreadsheet appearance

Corporate banking design

Complex dashboards

Colors:

Soft neutrals.

Focus on trust and clarity.

Mobile Experience

Mobile-first.

Optimize:

One-hand usage

Fast entry

Voice-first interactions

Future Roadmap (Do Not Build Yet)

Phase 2:

Shared family accounts

Savings goals

Subscription tracking

Phase 3:

Grocery planning

Meal planning

Household management

Phase 4:

Full Family Operating System

Expected Deliverables

Generate:

Full system architecture.

Database schema.

User journeys.

Wireframes.

API structure.

Frontend pages.

Backend services.

AI integration plan.

MVP feature prioritization.

Development roadmap.

Challenge assumptions and propose improvements where needed.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ffb0cbfb-c544-4d5a-a986-8e5ec3f6297d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

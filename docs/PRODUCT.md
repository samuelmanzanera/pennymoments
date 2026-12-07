# PennyMoments — Product specification (original)

> The founding prompt of the project, kept as-is for historical context.
> The project has since moved from the Lovable web app ("Mindful Budget") to
> the current monorepo (`apps/mobile` + `apps/landing`). Status notes added
> along the way are quoted as blockquotes.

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

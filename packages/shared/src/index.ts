/**
 * PennyMoments shared domain package.
 *
 * Pure TypeScript — no React, no React Native — so it can be used by the
 * mobile app (Expo) and, later, by the web app.
 *
 * The data model mirrors the web app's Supabase schema:
 * budgets (per month) → budget_categories → expenses, plus revenues
 * and ai_insights. Currency is EUR, formatted à la française.
 */

// ---------------------------------------------------------------------------
// Types (mirror of the Supabase tables)
// ---------------------------------------------------------------------------

export interface Budget {
  id: string;
  month: number; // 1-12
  year: number;
  total_budget: number;
}

export interface BudgetCategory {
  id: string;
  budget_id: string;
  name: string;
  planned_amount: number;
  sort_order: number;
}

export interface Expense {
  id: string;
  amount: number;
  merchant: string | null;
  date: string; // yyyy-mm-dd
  notes: string | null;
  category_id: string | null;
  source: "manual" | "voice" | "receipt";
  recurring: boolean;
  is_fixed: boolean;
  is_planned: boolean;
}

export interface Revenue {
  id: string;
  source: string;
  category: string;
  amount: number;
  date: string; // yyyy-mm-dd
  recurring: boolean;
}

export interface Insight {
  week_start: string; // yyyy-mm-dd (Monday)
  summary: string;
  recommendations: string[];
  created_at: string;
}

export interface Profile {
  name: string;
}

/** Coach feedback loop — dismissed suggestion ids with their dismiss date. */
export interface CoachFeedback {
  dismissed: Record<string, string>; // id → ISO date
}

/** Financial-education progress. */
export interface EducationProgress {
  completed: string[]; // lesson ids
}

export interface AppData {
  version: 2;
  profile: Profile;
  budgets: Budget[];
  categories: BudgetCategory[];
  expenses: Expense[];
  revenues: Revenue[];
  insights: Insight[];
  coach_feedback?: CoachFeedback;
  education_progress?: EducationProgress;
}

// ---------------------------------------------------------------------------
// Money formatting — "1 234 €" / "1 234,56 €" (fr-FR, no Intl dependency)
// ---------------------------------------------------------------------------

const THIN_SPACE = "\u202f";

function groupDigits(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, THIN_SPACE);
}

function frNumber(value: number, decimals: number): string {
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, dec] = fixed.split(".");
  const text = groupDigits(int) + (dec !== undefined ? `,${dec}` : "");
  return `${value < 0 ? "−" : ""}${text}`;
}

/** "1 234 €" — rounded, like the web app's eur. */
export function eur(amount: number): string {
  return `${frNumber(Math.round(amount), 0)}${THIN_SPACE}€`;
}

/** "1 234,56 €" — like the web app's eurPrecise. */
export function eurPrecise(amount: number): string {
  return `${frNumber(amount, 2)}${THIN_SPACE}€`;
}

// ---------------------------------------------------------------------------
// Dates — French month names, no Intl dependency
// ---------------------------------------------------------------------------

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

const MONTHS_SHORT = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

export function currentMonth(date: Date = new Date()): { month: number; year: number } {
  return { month: date.getMonth() + 1, year: date.getFullYear() };
}

export function todayISO(): string {
  return dateToISO(new Date());
}

export function dateToISO(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** "décembre 2026" — same as the web app's monthLabel(month, year). */
export function monthLabel(month: number, year: number): string {
  return `${MONTHS[(month - 1) % 12]} ${year}`;
}

/** Month name alone: "décembre". */
export function monthName(month: number): string {
  return MONTHS[(month - 1) % 12];
}

/** "3 déc." — like the web app's expense date display. */
export function dayShort(isoDate: string): string {
  const [, m, d] = isoDate.split("-").map(Number);
  return `${d} ${MONTHS_SHORT[(m ?? 1) - 1]}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** ISO date of the Monday of the week containing `date`. */
export function weekStart(date: Date = new Date()): string {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isoDaysAgo(days: number, from: Date = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Revenue categories (same as the web app)
// ---------------------------------------------------------------------------

export const REVENUE_CATEGORIES = [
  { id: "salary", label: "Salaire" },
  { id: "freelance", label: "Freelance" },
  { id: "benefits", label: "Aides / CAF" },
  { id: "rental", label: "Location" },
  { id: "investment", label: "Investissement" },
  { id: "other", label: "Autre" },
] as const;

export function revenueCategoryLabel(id: string): string {
  return REVENUE_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

// ---------------------------------------------------------------------------
// Month queries
// ---------------------------------------------------------------------------

export function getBudget(data: AppData, month: number, year: number): Budget | null {
  return data.budgets.find((b) => b.month === month && b.year === year) ?? null;
}

export function getCategories(data: AppData, budgetId: string): BudgetCategory[] {
  return data.categories
    .filter((c) => c.budget_id === budgetId)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function monthExpenses(data: AppData, month: number, year: number): Expense[] {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const endMonth = month === 12 ? 1 : month + 1;
  const endYear = month === 12 ? year + 1 : year;
  const end = `${endYear}-${String(endMonth).padStart(2, "0")}-01`;
  return data.expenses
    .filter((e) => e.date >= start && e.date < end)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function monthRevenues(data: AppData, month: number, year: number): Revenue[] {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const endMonth = month === 12 ? 1 : month + 1;
  const endYear = month === 12 ? year + 1 : year;
  const end = `${endYear}-${String(endMonth).padStart(2, "0")}-01`;
  return data.revenues
    .filter((r) => r.date >= start && r.date < end)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function spentByCategory(expenses: Expense[]): Record<string, number> {
  const map: Record<string, number> = {};
  let total = 0;
  for (const e of expenses) {
    total += e.amount;
    if (e.category_id) map[e.category_id] = (map[e.category_id] ?? 0) + e.amount;
  }
  return { ...map, __total: total };
}

export interface MonthOverview {
  budget: Budget | null;
  categories: BudgetCategory[];
  expenses: Expense[];
  revenues: Revenue[];
  spentByCat: Record<string, number>;
  totalSpent: number;
  totalRevenue: number;
}

export function monthOverview(data: AppData, month: number, year: number): MonthOverview {
  const budget = getBudget(data, month, year);
  const categories = budget ? getCategories(data, budget.id) : [];
  const expenses = monthExpenses(data, month, year);
  const revenues = monthRevenues(data, month, year);
  const byCat = spentByCategory(expenses);
  return {
    budget,
    categories,
    expenses,
    revenues,
    spentByCat: byCat,
    totalSpent: byCat.__total ?? 0,
    totalRevenue: revenues.reduce((s, r) => s + r.amount, 0),
  };
}

// ---------------------------------------------------------------------------
// Weekly insight — local heuristic version of the web app's AI coach
// ---------------------------------------------------------------------------

export function generateWeeklyInsight(data: AppData, now: Date = new Date()): Insight {
  const end = isoDaysAgo(0, now);
  const start = isoDaysAgo(6, now);
  const prevStart = isoDaysAgo(13, now);

  const current = data.expenses.filter((e) => e.date >= start && e.date <= end);
  const previous = data.expenses.filter((e) => e.date >= prevStart && e.date < start);

  const total = current.reduce((s, e) => s + e.amount, 0);
  const prevTotal = previous.reduce((s, e) => s + e.amount, 0);

  const byCat: Record<string, number> = {};
  for (const e of current) {
    if (!e.category_id) continue;
    byCat[e.category_id] = (byCat[e.category_id] ?? 0) + e.amount;
  }
  const topId = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0]?.[0];
  const topName = topId ? (data.categories.find((c) => c.id === topId)?.name ?? null) : null;

  let trend: string;
  if (prevTotal === 0) {
    trend =
      total > 0
        ? `Vous avez dépensé ${eur(total)} sur vos 7 derniers jours.`
        : "Aucune dépense ces 7 derniers jours — un vrai calme.";
  } else {
    const delta = Math.round(((total - prevTotal) / prevTotal) * 100);
    if (delta >= 100) {
      trend = `Vous avez dépensé ${eur(total)} cette semaine, nettement plus que les ${eur(prevTotal)} de la semaine précédente.`;
    } else if (delta <= -100) {
      trend = `Vous avez dépensé ${eur(total)} cette semaine, bien moins que les ${eur(prevTotal)} de la semaine précédente. Bien joué.`;
    } else if (delta > 5) {
      trend = `Vous avez dépensé ${eur(total)} cette semaine, soit ${delta}% de plus que la semaine précédente.`;
    } else if (delta < -5) {
      trend = `Vous avez dépensé ${eur(total)} cette semaine, soit ${Math.abs(delta)}% de moins que la semaine précédente. Bien joué.`;
    } else {
      trend = `Vous avez dépensé ${eur(total)} cette semaine, un rythme stable par rapport à la semaine dernière.`;
    }
  }

  const recommendations: string[] = [];
  if (topName) {
    recommendations.push(
      `Gros poste cette semaine : « ${topName} ». Y jeter un œil une fois par semaine suffit pour garder le cap.`,
    );
  }
  for (const c of data.categories) {
    const spent = data.expenses
      .filter((e) => e.category_id === c.id)
      .reduce((s, e) => s + e.amount, 0);
    if (c.planned_amount > 0 && spent > c.planned_amount) {
      recommendations.push(
        `« ${c.name} » dépasse son budget mensuel de ${eur(spent - c.planned_amount)}. Vous pouvez l'ajuster en douceur.`,
      );
    }
  }
  if (recommendations.length === 0) {
    recommendations.push("Vos dépenses restent sous contrôle. Gardez ce rythme tranquille.");
  }

  return {
    week_start: weekStart(now),
    summary: trend,
    recommendations: recommendations.slice(0, 3),
    created_at: now.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Seed data — same categories as the web app's suggestions
// ---------------------------------------------------------------------------

export const SUGGESTED_CATEGORIES = [
  { name: "Logement", planned_amount: 1000 },
  { name: "Courses", planned_amount: 500 },
  { name: "Bébé", planned_amount: 200 },
  { name: "Transport", planned_amount: 150 },
  { name: "Santé", planned_amount: 100 },
];

function dayOfMonthOrToday(year: number, month: number, day: number, now: Date): string {
  const today = todayISO();
  const candidate = `${year}-${String(month).padStart(2, "0")}-${String(Math.min(day, daysInMonth(year, month))).padStart(2, "0")}`;
  return candidate <= today ? candidate : today;
}

export function createSeedData(now: Date = new Date()): AppData {
  const { month, year } = currentMonth(now);
  const budgetId = "budget-current";
  const categories: BudgetCategory[] = SUGGESTED_CATEGORIES.map((s, i) => ({
    id: `cat-${i + 1}`,
    budget_id: budgetId,
    name: s.name,
    planned_amount: s.planned_amount,
    sort_order: i,
  }));
  const budget: Budget = {
    id: budgetId,
    month,
    year,
    total_budget: SUGGESTED_CATEGORIES.reduce((s, c) => s + c.planned_amount, 0),
  };

  const catId = (name: string) => categories.find((c) => c.name === name)?.id ?? null;

  interface SeedEntry {
    daysAgo?: number;
    day?: number;
    amount: number;
    merchant: string | null;
    notes?: string;
    category: string | null;
    fixed?: boolean;
    planned?: boolean;
  }

  const entries: SeedEntry[] = [
    { day: 1, amount: 850, merchant: "Loyer", category: "Logement", fixed: true, planned: true },
    { daysAgo: 5, amount: 62.4, merchant: "EDF", category: "Logement", fixed: true },
    {
      daysAgo: 0,
      amount: 76.3,
      merchant: "Carrefour",
      category: "Courses",
      notes: "Courses de la semaine",
    },
    { daysAgo: 1, amount: 8.4, merchant: "Boulangerie", category: "Courses" },
    { daysAgo: 6, amount: 112.8, merchant: "Carrefour", category: "Courses" },
    { daysAgo: 2, amount: 48.9, merchant: "Pharmacie", category: "Bébé", notes: "Couches + lait" },
    { daysAgo: 9, amount: 23.9, merchant: "Kiabi", category: "Bébé", notes: "Vêtements" },
    { daysAgo: 3, amount: 55, merchant: "Total", category: "Transport", notes: "Essence" },
    { day: 2, amount: 86.4, merchant: "Navigo", category: "Transport", fixed: true },
    { daysAgo: 1, amount: 12.6, merchant: "Pharmacie", category: "Santé" },
    { daysAgo: 8, amount: 30, merchant: "Kiné", category: "Santé" },
    { daysAgo: 4, amount: 28, merchant: "Cinéma", category: null, notes: "Sortie en famille" },
  ];

  const expenses: Expense[] = entries.map((entry, i) => {
    const date =
      entry.day !== undefined
        ? dayOfMonthOrToday(year, month, entry.day, now)
        : isoDaysAgo(entry.daysAgo ?? 0, now);
    const clamped = date <= todayISO() ? date : isoDaysAgo(entry.daysAgo ?? 0, now);
    return {
      id: `seed-exp-${i + 1}`,
      amount: entry.amount,
      merchant: entry.merchant,
      date: clamped,
      notes: entry.notes ?? null,
      category_id: entry.category ? catId(entry.category) : null,
      source: "manual" as const,
      recurring: false,
      is_fixed: entry.fixed ?? false,
      is_planned: entry.planned ?? false,
    };
  });

  const day1 = dayOfMonthOrToday(year, month, 1, now);
  const day5 = dayOfMonthOrToday(year, month, 5, now);
  const revenues: Revenue[] = [
    {
      id: "seed-rev-1",
      source: `Salaire ${monthName(month)}`,
      category: "salary",
      amount: 2450,
      date: day1,
      recurring: true,
    },
    {
      id: "seed-rev-2",
      source: "Aides CAF",
      category: "benefits",
      amount: 123.5,
      date: day5,
      recurring: true,
    },
  ];

  return {
    version: 2,
    profile: { name: "Samuel" },
    budgets: [budget],
    categories,
    expenses,
    revenues,
    insights: [],
    coach_feedback: { dismissed: {} },
    education_progress: { completed: [] },
  };
}

// ---------------------------------------------------------------------------
// Feature modules — budget templates, financial education, agentic coach
// ---------------------------------------------------------------------------

export * from "./budget-templates";
export * from "./education";
export * from "./coach";

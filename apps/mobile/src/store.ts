import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  createSeedData,
  AppData,
  Budget,
  Expense,
  Insight,
  Revenue,
  SUGGESTED_CATEGORIES,
  currentMonth,
  generateWeeklyInsight,
  getCategories,
  monthOverview,
} from "@pennymoments/shared";

interface Store {
  data: AppData;
  // Budget
  createBudget: (withSuggested: boolean) => string;
  createBudgetFromTemplate: (categories: { name: string; amount: number }[]) => void;
  addCategory: (name: string, amount: number) => string;
  /** Creates a category with no planned amount if absent; returns its id. */
  ensureCategory: (name: string) => string;
  deleteCategory: (id: string) => void;
  updateCategoryAmount: (id: string, amount: number) => void;
  // Expenses
  addExpense: (input: {
    amount: number;
    merchant: string;
    categoryId: string | null;
    date: string;
    notes: string;
    recurring: boolean;
    source?: Expense["source"];
  }) => string;
  // Revenues
  addRevenue: (input: {
    source: string;
    category: string;
    amount: number;
    date: string;
    recurring: boolean;
  }) => string;
  deleteRevenue: (id: string) => void;
  // Insights (local heuristic version of the AI coach)
  generateInsight: () => void;
  // Agentic coach — feedback loop
  dismissSuggestion: (id: string) => void;
  // Financial education
  completeLesson: (lessonId: string) => void;
  // Profile & data
  updateProfileName: (name: string) => void;
  restoreDemo: () => void;
  clearAll: () => void;
}

let counter = 0;
function newId(prefix: string): string {
  counter = (counter + 1) % 1000;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

const EMPTY_DATA: AppData = {
  version: 2,
  profile: { name: "" },
  budgets: [],
  categories: [],
  expenses: [],
  revenues: [],
  insights: [],
};

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      data: createSeedData(),

      createBudget: (withSuggested) => {
        const id = newId("budget");
        set((state) => {
          const { month, year } = currentMonth();
          const budget: Budget = {
            id,
            month,
            year,
            total_budget: withSuggested
              ? SUGGESTED_CATEGORIES.reduce((s, c) => s + c.planned_amount, 0)
              : 0,
          };
          const categories = withSuggested
            ? SUGGESTED_CATEGORIES.map((s, i) => ({
                id: newId("cat"),
                budget_id: budget.id,
                name: s.name,
                planned_amount: s.planned_amount,
                sort_order: i,
              }))
            : [];
          return {
            data: {
              ...state.data,
              budgets: [...state.data.budgets, budget],
              categories: [...state.data.categories, ...categories],
            },
          };
        });
        return id;
      },

      createBudgetFromTemplate: (categories) => {
        set((state) => {
          const { month, year } = currentMonth();
          const id = newId("budget");
          const total = categories.reduce((s, c) => s + c.amount, 0);
          const budget: Budget = { id, month, year, total_budget: total };
          const newCategories = categories.map((c, i) => ({
            id: newId("cat"),
            budget_id: id,
            name: c.name,
            planned_amount: c.amount,
            sort_order: i,
          }));
          return {
            data: {
              ...state.data,
              budgets: [...state.data.budgets, budget],
              categories: [...state.data.categories, ...newCategories],
            },
          };
        });
      },

      addCategory: (name, amount) => {
        const id = newId("cat");
        set((state) => {
          const { month, year } = currentMonth();
          const overview = monthOverview(state.data, month, year);
          if (!overview.budget) return state;
          const budgetId = overview.budget.id;
          const categories = getCategories(state.data, budgetId);
          const plannedTotal = categories.reduce((sum, c) => sum + c.planned_amount, 0);
          const category = {
            id,
            budget_id: budgetId,
            name: name.trim(),
            planned_amount: amount,
            sort_order: categories.length,
          };
          return {
            data: {
              ...state.data,
              categories: [...state.data.categories, category],
              budgets: state.data.budgets.map((b) =>
                b.id === budgetId ? { ...b, total_budget: plannedTotal + amount } : b,
              ),
            },
          };
        });
        return id;
      },

      ensureCategory: (name) => {
        const trimmed = name.trim();
        // Fast path: already exists anywhere (any month's budget).
        const existing = get().data.categories.find(
          (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase(),
        );
        if (existing) return existing.id;

        const id = newId("cat");
        set((state) => {
          const { month, year } = currentMonth();
          const overview = monthOverview(state.data, month, year);
          if (!overview.budget) return state;
          const budgetId = overview.budget.id;
          const siblings = getCategories(state.data, budgetId);
          return {
            data: {
              ...state.data,
              categories: [
                ...state.data.categories,
                {
                  id,
                  budget_id: budgetId,
                  name: trimmed,
                  planned_amount: 0,
                  sort_order: siblings.length,
                },
              ],
            },
          };
        });
        return id;
      },

      deleteCategory: (id) =>
        set((state) => {
          const category = state.data.categories.find((c) => c.id === id);
          if (!category) return state;
          const remaining = state.data.categories.filter(
            (c) => c.id !== id && c.budget_id === category.budget_id,
          );
          const newTotal = remaining.reduce((s, c) => s + c.planned_amount, 0);
          return {
            data: {
              ...state.data,
              categories: state.data.categories.filter((c) => c.id !== id),
              expenses: state.data.expenses.map((e) =>
                e.category_id === id ? { ...e, category_id: null } : e,
              ),
              budgets: state.data.budgets.map((b) =>
                b.id === category.budget_id ? { ...b, total_budget: newTotal } : b,
              ),
            },
          };
        }),

      updateCategoryAmount: (id, amount) =>
        set((state) => {
          const category = state.data.categories.find((c) => c.id === id);
          if (!category) return state;
          const siblings = state.data.categories.filter(
            (c) => c.budget_id === category.budget_id && c.id !== id,
          );
          const newTotal = siblings.reduce((s, c) => s + c.planned_amount, 0) + amount;
          return {
            data: {
              ...state.data,
              categories: state.data.categories.map((c) =>
                c.id === id ? { ...c, planned_amount: amount } : c,
              ),
              budgets: state.data.budgets.map((b) =>
                b.id === category.budget_id ? { ...b, total_budget: newTotal } : b,
              ),
            },
          };
        }),

      addExpense: ({ amount, merchant, categoryId, date, notes, recurring, source = "manual" }) => {
        const id = newId("exp");
        set((state) => {
          const expense: Expense = {
            id,
            amount,
            merchant: merchant.trim() || null,
            date,
            notes: notes.trim() || null,
            category_id: categoryId,
            source,
            recurring,
            is_fixed: false,
            is_planned: false,
          };
          return { data: { ...state.data, expenses: [expense, ...state.data.expenses] } };
        });
        return id;
      },

      addRevenue: ({ source, category, amount, date, recurring }) => {
        const id = newId("rev");
        set((state) => {
          const revenue: Revenue = {
            id,
            source: source.trim(),
            category,
            amount,
            date,
            recurring,
          };
          return { data: { ...state.data, revenues: [revenue, ...state.data.revenues] } };
        });
        return id;
      },

      deleteRevenue: (id) =>
        set((state) => ({
          data: { ...state.data, revenues: state.data.revenues.filter((r) => r.id !== id) },
        })),

      generateInsight: () =>
        set((state) => {
          const insight: Insight = generateWeeklyInsight(state.data);
          const insights = [
            insight,
            ...state.data.insights.filter((i) => i.week_start !== insight.week_start),
          ];
          return { data: { ...state.data, insights } };
        }),

      dismissSuggestion: (id) =>
        set((state) => ({
          data: {
            ...state.data,
            coach_feedback: {
              dismissed: {
                ...state.data.coach_feedback?.dismissed,
                [id]: new Date().toISOString(),
              },
            },
          },
        })),

      completeLesson: (lessonId) =>
        set((state) => {
          const completed = state.data.education_progress?.completed ?? [];
          if (completed.includes(lessonId)) return state;
          return {
            data: {
              ...state.data,
              education_progress: { completed: [...completed, lessonId] },
            },
          };
        }),

      updateProfileName: (name) =>
        set((state) => ({ data: { ...state.data, profile: { ...state.data.profile, name } } })),

      restoreDemo: () => set({ data: createSeedData() }),

      clearAll: () =>
        set((state) => ({
          data: { ...EMPTY_DATA, profile: state.data.profile },
        })),
    }),
    {
      name: "pennymoments-data-v2",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

export { getCategories };

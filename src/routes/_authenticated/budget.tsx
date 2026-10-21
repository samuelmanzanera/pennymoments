import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { eur, currentMonth, monthLabel } from "@/lib/format";
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { Slider } from "@/components/ui/slider";

export const Route = createFileRoute("/_authenticated/budget")({
  head: () => ({
    meta: [
      { title: "Budget — Mindful Budget" },
      { name: "description", content: "Planifiez les catégories de votre budget mensuel." },
    ],
  }),
  component: BudgetPage,
});

const SUGGESTED = [
  { name: "Logement", planned_amount: 1000 },
  { name: "Courses", planned_amount: 500 },
  { name: "Bébé", planned_amount: 200 },
  { name: "Transport", planned_amount: 150 },
  { name: "Santé", planned_amount: 100 },
];

function BudgetPage() {
  const qc = useQueryClient();
  const { month, year } = currentMonth();
  const [newName, setNewName] = useState("");
  const [newAmount, setNewAmount] = useState("");

  const { data, isFetching: isBudgetFetching } = useQuery({
    queryKey: ["budget", month, year],
    queryFn: async () => {
      const { data: budget } = await supabase
        .from("budgets")
        .select("*")
        .eq("month", month)
        .eq("year", year)
        .maybeSingle();
      if (!budget) return { budget: null, categories: [] };
      const { data: categories } = await supabase
        .from("budget_categories")
        .select("*")
        .eq("budget_id", budget.id)
        .order("sort_order");
      return { budget, categories: categories ?? [] };
    },
  });

  const { data: revenues = [], isFetching: isRevenuesFetching } = useQuery({
    queryKey: ["revenues", month, year],
    queryFn: async () => {
      const start = `${year}-${String(month).padStart(2, "0")}-01`;
      const end = new Date(year, month, 1).toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from("revenues")
        .select("*")
        .gte("date", start)
        .lt("date", end)
        .order("date", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const allocatedBudget = revenues.reduce((sum, revenue) => sum + Number(revenue.amount), 0);

  const createBudget = useMutation({
    mutationFn: async (withSuggested: boolean) => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Non connecté");
      const { data: b, error } = await supabase
        .from("budgets")
        .insert({ user_id: u.user.id, month, year, total_budget: 0 })
        .select()
        .single();
      if (error) throw error;
      if (withSuggested) {
        await supabase.from("budget_categories").insert(
          SUGGESTED.map((s, i) => ({
            budget_id: b.id,
            user_id: u.user!.id,
            name: s.name,
            planned_amount: s.planned_amount,
            sort_order: i,
          })),
        );
        await supabase
          .from("budgets")
          .update({ total_budget: SUGGESTED.reduce((s, c) => s + c.planned_amount, 0) })
          .eq("id", b.id);
      }
      return b;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Budget créé");
    },
  });

  const addCategory = useMutation({
    mutationFn: async () => {
      if (!data?.budget) return;
      const amt = Number(newAmount.replace(",", "."));
      if (!newName.trim() || !Number.isFinite(amt) || amt <= 0) {
        throw new Error("Nom et montant requis");
      }
      const plannedTotal = data.categories.reduce(
        (sum, category) => sum + Number(category.planned_amount),
        0,
      );
      if (amt > allocatedBudget - plannedTotal) {
        throw new Error("Le montant dépasse le budget restant");
      }
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Non connecté");
      const { error } = await supabase.from("budget_categories").insert({
        budget_id: data.budget.id,
        user_id: u.user.id,
        name: newName.trim(),
        planned_amount: amt,
        sort_order: data.categories.length,
      });
      if (error) throw error;
      const newTotal = plannedTotal + amt;
      const { error: budgetError } = await supabase
        .from("budgets")
        .update({ total_budget: newTotal })
        .eq("id", data.budget.id);
      if (budgetError) throw budgetError;
    },
    onSuccess: () => {
      setNewName("");
      setNewAmount("");
      qc.invalidateQueries({ queryKey: ["budget"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("budget_categories").delete().eq("id", id);
      if (data?.budget) {
        const remaining = data.categories.filter((c) => c.id !== id);
        const newTotal = remaining.reduce((s, c) => s + Number(c.planned_amount), 0);
        await supabase.from("budgets").update({ total_budget: newTotal }).eq("id", data.budget.id);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const updateAmount = useMutation({
    mutationFn: async ({ id, amount }: { id: string; amount: number }) => {
      if (!data?.budget) throw new Error("Budget introuvable");
      if (!Number.isFinite(amount) || amount < 0) throw new Error("Montant invalide");
      const category = data.categories.find((item) => item.id === id);
      if (!category) throw new Error("Catégorie introuvable");
      const plannedWithoutCategory = data.categories.reduce(
        (sum, item) => sum + (item.id === id ? 0 : Number(item.planned_amount)),
        0,
      );
      if (
        amount > Number(category.planned_amount) &&
        plannedWithoutCategory + amount > allocatedBudget
      ) {
        throw new Error("Le montant dépasse le budget restant");
      }
      const { error } = await supabase
        .from("budget_categories")
        .update({ planned_amount: amount })
        .eq("id", id);
      if (error) throw error;
      const newTotal = plannedWithoutCategory + amount;
      const { error: budgetError } = await supabase
        .from("budgets")
        .update({ total_budget: newTotal })
        .eq("id", data.budget.id);
      if (budgetError) throw budgetError;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  if (isBudgetFetching || isRevenuesFetching) {
    return (
      <AppShell subtitle="Budget" title={monthLabel(month, year)}>
        <div className="h-40 rounded-2xl bg-muted animate-pulse" />
      </AppShell>
    );
  }

  if (!data?.budget) {
    return (
      <AppShell subtitle="Budget" title={monthLabel(month, year)}>
        <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-[var(--shadow-soft)]">
          <h2 className="font-display text-xl">Aucun budget pour ce mois</h2>
          <p className="text-sm text-muted-foreground mt-2">
            Démarrez avec nos catégories suggérées, ou créez le vôtre.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Button className="h-11 rounded-xl" onClick={() => createBudget.mutate(true)}>
              Utiliser les suggestions
            </Button>
            <Button
              variant="outline"
              className="h-11 rounded-xl"
              onClick={() => createBudget.mutate(false)}
            >
              Partir de zéro
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  const total = data.categories.reduce((s, c) => s + Number(c.planned_amount), 0);
  const remainingBudget = allocatedBudget - total;

  return (
    <AppShell subtitle="Budget" title={monthLabel(month, year)}>
      <div className="rounded-2xl bg-secondary p-4 flex items-baseline justify-between">
        <span className="text-sm text-secondary-foreground">Total planifié</span>
        <span className="font-display text-2xl">{eur.format(total)}</span>
      </div>
      <div className="mt-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">Budget disponible (revenus du mois)</span>
          <span className="font-medium tabular-nums">{eur.format(allocatedBudget)}</span>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">
            {remainingBudget < 0 ? "Dépassement" : "Reste à répartir"}
          </span>
          <span
            className={`font-display text-xl tabular-nums ${remainingBudget < 0 ? "text-destructive" : ""}`}
          >
            {eur.format(Math.abs(remainingBudget))}
          </span>
        </div>
        <Slider max={allocatedBudget} value={[total]} disabled className="mt-3" />
      </div>

      <section className="mt-5 space-y-2.5">
        {data.categories.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3"
          >
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{c.name}</p>
            </div>
            <Input
              type="number"
              inputMode="decimal"
              min="0"
              max={Math.max(
                0,
                allocatedBudget -
                  data.categories.reduce(
                    (sum, category) =>
                      sum + (category.id === c.id ? 0 : Number(category.planned_amount)),
                    0,
                  ),
              )}
              step="0.01"
              defaultValue={Number(c.planned_amount)}
              onBlur={async (e) => {
                const input = e.currentTarget;
                const v = Number(input.value);
                if (v !== Number(c.planned_amount)) {
                  if (!Number.isFinite(v) || v < 0) {
                    toast.error("Montant invalide");
                    input.value = String(Number(c.planned_amount));
                    return;
                  }
                  if (
                    v > Number(c.planned_amount) &&
                    total - Number(c.planned_amount) + v > allocatedBudget
                  ) {
                    toast.error("Le montant dépasse le budget restant");
                    input.value = String(Number(c.planned_amount));
                    return;
                  }
                  try {
                    await updateAmount.mutateAsync({ id: c.id, amount: v });
                  } catch (error) {
                    input.value = String(Number(c.planned_amount));
                    toast.error(
                      error instanceof Error ? error.message : "Impossible de modifier le montant",
                    );
                  }
                }
              }}
              className="w-24 h-10 rounded-lg text-right tabular-nums"
            />
            <span className="text-xs text-muted-foreground">€</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => deleteCategory.mutate(c.id)}
              aria-label="Supprimer"
            >
              <Trash2 className="h-4 w-4 text-muted-foreground" />
            </Button>
          </div>
        ))}
      </section>

      <section className="mt-5 rounded-2xl border border-dashed border-border bg-surface p-4">
        <Label className="text-xs uppercase tracking-wider text-muted-foreground">
          Ajouter une catégorie
        </Label>
        <div className="mt-2 flex gap-2">
          <Input
            placeholder="Ex : Loisirs"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="h-11 rounded-xl flex-1"
          />
          <Input
            type="number"
            inputMode="decimal"
            placeholder="€"
            min="0"
            max={Math.max(0, remainingBudget)}
            step="0.01"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            className="h-11 rounded-xl w-24 text-right"
          />
        </div>
        <Button
          onClick={() => addCategory.mutate()}
          disabled={addCategory.isPending || remainingBudget <= 0}
          className="mt-3 w-full h-11 rounded-xl"
        >
          <Plus className="h-4 w-4" /> Ajouter
        </Button>
      </section>

      <div className="mt-6 text-center">
        <Link to="/dashboard" className="text-sm text-muted-foreground">
          Retour au tableau de bord
        </Link>
      </div>
    </AppShell>
  );
}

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

  const { data, isLoading } = useQuery({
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
      if (!newName.trim() || !amt) throw new Error("Nom et montant requis");
      const { data: u } = await supabase.auth.getUser();
      await supabase.from("budget_categories").insert({
        budget_id: data.budget.id,
        user_id: u.user!.id,
        name: newName.trim(),
        planned_amount: amt,
        sort_order: data.categories.length,
      });
      const newTotal = data.categories.reduce((s, c) => s + Number(c.planned_amount), 0) + amt;
      await supabase.from("budgets").update({ total_budget: newTotal }).eq("id", data.budget.id);
    },
    onSuccess: () => {
      setNewName("");
      setNewAmount("");
      qc.invalidateQueries({ queryKey: ["budget"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: any) => toast.error(e.message),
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
      await supabase.from("budget_categories").update({ planned_amount: amount }).eq("id", id);
      if (data?.budget) {
        const newTotal = data.categories.reduce(
          (s, c) => s + (c.id === id ? amount : Number(c.planned_amount)),
          0,
        );
        await supabase.from("budgets").update({ total_budget: newTotal }).eq("id", data.budget.id);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  if (isLoading) {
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
            <Button variant="outline" className="h-11 rounded-xl" onClick={() => createBudget.mutate(false)}>
              Partir de zéro
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  const total = data.categories.reduce((s, c) => s + Number(c.planned_amount), 0);

  return (
    <AppShell subtitle="Budget" title={monthLabel(month, year)}>
      <div className="rounded-2xl bg-secondary p-4 flex items-baseline justify-between">
        <span className="text-sm text-secondary-foreground">Total planifié</span>
        <span className="font-display text-2xl">{eur.format(total)}</span>
      </div>

      <section className="mt-5 space-y-2.5">
        {data.categories.map((c) => (
          <div key={c.id} className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{c.name}</p>
            </div>
            <Input
              type="number"
              inputMode="decimal"
              defaultValue={Number(c.planned_amount)}
              onBlur={(e) => {
                const v = Number(e.target.value);
                if (v !== Number(c.planned_amount)) updateAmount.mutate({ id: c.id, amount: v });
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
        <Label className="text-xs uppercase tracking-wider text-muted-foreground">Ajouter une catégorie</Label>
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
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            className="h-11 rounded-xl w-24 text-right"
          />
        </div>
        <Button
          onClick={() => addCategory.mutate()}
          disabled={addCategory.isPending}
          className="mt-3 w-full h-11 rounded-xl"
        >
          <Plus className="h-4 w-4" /> Ajouter
        </Button>
      </section>

      <div className="mt-6 text-center">
        <Link to="/dashboard" className="text-sm text-muted-foreground">Retour au tableau de bord</Link>
      </div>
    </AppShell>
  );
}

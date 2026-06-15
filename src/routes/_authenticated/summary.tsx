import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Progress } from "@/components/ui/progress";
import { eur, currentMonth, monthLabel } from "@/lib/format";
import { TrendingUp, TrendingDown, CheckCircle2, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/summary")({
  head: () => ({ meta: [{ title: "Bilan mensuel — Mindful Budget" }] }),
  component: Summary,
});

function Summary() {
  const { month, year } = currentMonth();
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const end = new Date(year, month, 1).toISOString().slice(0, 10);

  const { data, isLoading } = useQuery({
    queryKey: ["summary", month, year],
    queryFn: async () => {
      const [{ data: budget }, { data: revenues }, { data: expenses }] = await Promise.all([
        supabase.from("budgets").select("id, total_budget").eq("month", month).eq("year", year).maybeSingle(),
        supabase.from("revenues").select("amount, category").gte("date", start).lt("date", end),
        supabase.from("expenses").select("amount, category_id, is_fixed, is_planned").gte("date", start).lt("date", end).eq("is_planned", false),
      ]);
      const cats = budget
        ? (await supabase.from("budget_categories").select("*").eq("budget_id", budget.id)).data ?? []
        : [];
      return { budget, revenues: revenues ?? [], expenses: expenses ?? [], cats };
    },
  });

  if (isLoading || !data) {
    return (
      <AppShell subtitle={monthLabel(month, year)} title="Bilan">
        <div className="h-40 rounded-2xl bg-muted animate-pulse" />
      </AppShell>
    );
  }

  const totalRevenue = data.revenues.reduce((s, r) => s + Number(r.amount), 0);
  const totalExpenses = data.expenses.reduce((s, e) => s + Number(e.amount), 0);
  const fixed = data.expenses.filter((e) => e.is_fixed).reduce((s, e) => s + Number(e.amount), 0);
  const variable = totalExpenses - fixed;
  const balance = totalRevenue - totalExpenses;
  const budgetTotal = Number(data.budget?.total_budget ?? 0);
  const budgetRatio = budgetTotal > 0 ? (totalExpenses / budgetTotal) * 100 : 0;

  // Top spending categories
  const spentByCat = new Map<string, number>();
  for (const e of data.expenses) {
    if (e.category_id) {
      spentByCat.set(e.category_id, (spentByCat.get(e.category_id) ?? 0) + Number(e.amount));
    }
  }
  const topCats = [...spentByCat.entries()]
    .map(([id, amt]) => ({ cat: data.cats.find((c) => c.id === id), amt }))
    .filter((x) => x.cat)
    .sort((a, b) => b.amt - a.amt)
    .slice(0, 5);

  const healthy = balance >= 0 && (budgetTotal === 0 || totalExpenses <= budgetTotal);

  return (
    <AppShell subtitle={monthLabel(month, year)} title="Bilan mensuel">
      {/* Health banner */}
      <section className={`rounded-3xl p-5 flex items-start gap-3 ${
        healthy ? "bg-primary/10 border border-primary/20" : "bg-destructive/10 border border-destructive/20"
      }`}>
        {healthy ? (
          <CheckCircle2 className="h-6 w-6 text-primary shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="h-6 w-6 text-destructive shrink-0 mt-0.5" />
        )}
        <div>
          <p className="font-medium text-sm">
            {healthy ? "Tout va bien" : "Attention à votre équilibre"}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {healthy
              ? "Vos dépenses restent sous vos revenus et votre budget."
              : "Vos dépenses dépassent vos revenus ou votre budget prévu."}
          </p>
        </div>
      </section>

      {/* Key figures */}
      <section className="mt-5 grid grid-cols-2 gap-3">
        <Stat label="Revenus" value={eur.format(totalRevenue)} icon={<TrendingUp className="h-4 w-4 text-primary" />} />
        <Stat label="Dépenses" value={eur.format(totalExpenses)} icon={<TrendingDown className="h-4 w-4 text-destructive" />} />
        <Stat label="Solde net" value={eur.format(balance)} highlight={balance < 0 ? "negative" : "positive"} />
        <Stat label="Budget prévu" value={eur.format(budgetTotal)} />
      </section>

      {/* Budget vs actual */}
      {budgetTotal > 0 && (
        <section className="mt-6 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-display text-lg mb-3">Budget vs réalité</h2>
          <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
            <span>{eur.format(totalExpenses)} dépensés</span>
            <span>sur {eur.format(budgetTotal)}</span>
          </div>
          <Progress value={Math.min(100, budgetRatio)} className="h-2.5" />
          <p className={`text-xs mt-2 ${budgetRatio > 100 ? "text-destructive" : "text-muted-foreground"}`}>
            {budgetRatio > 100
              ? `Vous avez dépassé de ${eur.format(totalExpenses - budgetTotal)}.`
              : `Il reste ${eur.format(budgetTotal - totalExpenses)} à dépenser.`}
          </p>
        </section>
      )}

      {/* Fixed vs variable */}
      {totalExpenses > 0 && (
        <section className="mt-6 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-display text-lg mb-3">Fixe vs variable</h2>
          <div className="flex h-3 rounded-full overflow-hidden bg-muted">
            <div className="bg-primary" style={{ width: `${(fixed / totalExpenses) * 100}%` }} />
            <div className="bg-accent-foreground/60" style={{ width: `${(variable / totalExpenses) * 100}%` }} />
          </div>
          <div className="mt-3 flex justify-between text-xs">
            <span><span className="inline-block w-2 h-2 rounded-full bg-primary mr-1.5" />Fixe : {eur.format(fixed)}</span>
            <span><span className="inline-block w-2 h-2 rounded-full bg-accent-foreground/60 mr-1.5" />Variable : {eur.format(variable)}</span>
          </div>
        </section>
      )}

      {/* Top categories */}
      {topCats.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-xl mb-3">Top dépenses</h2>
          <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
            {topCats.map(({ cat, amt }, i) => (
              <div key={cat!.id} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm">
                  <span className="text-muted-foreground mr-2 tabular-nums">{i + 1}.</span>
                  {cat!.name}
                </span>
                <span className="tabular-nums text-sm font-medium">{eur.format(amt)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

function Stat({ label, value, icon, highlight }: { label: string; value: string; icon?: React.ReactNode; highlight?: "positive" | "negative" }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
        {icon}{label}
      </div>
      <p className={`font-display text-2xl mt-1.5 tabular-nums ${
        highlight === "negative" ? "text-destructive" : highlight === "positive" ? "text-primary" : ""
      }`}>{value}</p>
    </div>
  );
}

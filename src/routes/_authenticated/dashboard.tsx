import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { eur, currentMonth, monthLabel } from "@/lib/format";
import { Sparkles, TrendingUp, LogOut, ArrowRight } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Tableau de bord — Mindful Budget" },
      { name: "description", content: "Vue d'ensemble de votre budget familial du mois." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { month, year } = currentMonth();

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", month, year],
    queryFn: async () => {
      const { data: budget } = await supabase
        .from("budgets")
        .select("id, total_budget")
        .eq("month", month)
        .eq("year", year)
        .maybeSingle();

      if (!budget) return { budget: null, categories: [], expenses: [], spentByCat: new Map() };

      const { data: categories } = await supabase
        .from("budget_categories")
        .select("*")
        .eq("budget_id", budget.id)
        .order("sort_order");

      const start = `${year}-${String(month).padStart(2, "0")}-01`;
      const end = new Date(year, month, 1).toISOString().slice(0, 10);
      const { data: expenses } = await supabase
        .from("expenses")
        .select("id, amount, merchant, date, category_id, source")
        .gte("date", start)
        .lt("date", end)
        .order("date", { ascending: false })
        .limit(50);

      const spentByCat = new Map<string, number>();
      let total = 0;
      for (const e of expenses ?? []) {
        total += Number(e.amount);
        if (e.category_id) {
          spentByCat.set(e.category_id, (spentByCat.get(e.category_id) ?? 0) + Number(e.amount));
        }
      }
      return { budget, categories: categories ?? [], expenses: expenses ?? [], spentByCat, total };
    },
  });

  // Realtime invalidation on expense changes
  useEffect(() => {
    const ch = supabase
      .channel("expenses-dashboard")
      .on("postgres_changes", { event: "*", schema: "public", table: "expenses" }, () => {
        qc.invalidateQueries({ queryKey: ["dashboard"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);

  async function handleSignOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
    toast.success("À bientôt 👋");
  }

  if (isLoading) {
    return (
      <AppShell subtitle="Tableau de bord" title="…">
        <div className="h-40 rounded-2xl bg-muted animate-pulse" />
      </AppShell>
    );
  }

  if (!data?.budget) {
    return (
      <AppShell
        subtitle={monthLabel(month, year)}
        title="Commençons"
        action={
          <Button variant="ghost" size="icon" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" />
          </Button>
        }
      >
        <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-[var(--shadow-soft)]">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl">Créez votre premier budget</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-xs mx-auto">
            Quelques catégories suffisent — vous pourrez ajuster à tout moment.
          </p>
          <Button asChild className="mt-5 h-11 rounded-xl">
            <Link to="/budget">Configurer mon budget</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const total = Number(data.budget.total_budget);
  const spent = data.total ?? 0;
  const remaining = total - spent;
  const pct = total > 0 ? Math.min(100, (spent / total) * 100) : 0;

  return (
    <AppShell
      subtitle={monthLabel(month, year)}
      title="Bonjour 👋"
      action={
        <Button variant="ghost" size="icon" onClick={handleSignOut} aria-label="Se déconnecter">
          <LogOut className="h-4 w-4" />
        </Button>
      }
    >
      {/* Hero card */}
      <section className="rounded-3xl bg-primary text-primary-foreground p-6 shadow-[var(--shadow-card)] relative overflow-hidden">
        <p className="text-xs uppercase tracking-[0.18em] opacity-70">Reste à dépenser</p>
        <p className="font-display text-5xl mt-2">{eur.format(Math.max(0, remaining))}</p>
        <div className="mt-4 h-1.5 rounded-full bg-primary-foreground/15 overflow-hidden">
          <div
            className="h-full bg-primary-foreground/80 rounded-full transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-3 flex justify-between text-xs opacity-80">
          <span>{eur.format(spent)} dépensés</span>
          <span>sur {eur.format(total)}</span>
        </div>
      </section>

      {/* Quick actions */}
      <section className="mt-5 grid grid-cols-3 gap-3">
        <QuickAction to="/add" label="Dépense" icon="－" />
        <QuickAction to="/revenues" label="Revenus" icon="＋" />
        <QuickAction to="/calendar" label="Calendrier" icon="▥" />
        <QuickAction to="/budget" label="Budget" icon="⊞" />
        <QuickAction to="/summary" label="Bilan mois" icon="◐" />
        <QuickAction to="/insights" label="Bilan IA" icon="✦" />
      </section>

      {/* Categories */}
      <section className="mt-6">
        <h2 className="font-display text-xl mb-3">Catégories</h2>
        <div className="space-y-2.5">
          {data.categories.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucune catégorie. <Link to="/budget" className="text-primary underline">En ajouter</Link>.</p>
          )}
          {data.categories.map((c) => {
            const s = Number(data.spentByCat?.get(c.id) ?? 0);
            const p = Number(c.planned_amount);
            const ratio = p > 0 ? Math.min(100, (s / p) * 100) : 0;
            const over = s > p && p > 0;
            return (
              <div key={c.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm">{c.name}</span>
                  <span className={`text-xs tabular-nums ${over ? "text-destructive" : "text-muted-foreground"}`}>
                    {eur.format(s)} / {eur.format(p)}
                  </span>
                </div>
                <Progress value={ratio} className="h-2" />
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent */}
      {data.expenses.length > 0 && (
        <section className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl">Dernières dépenses</h2>
            {/* <Link to="/add" className="text-xs text-muted-foreground inline-flex items-center gap-1">
              Tout voir <ArrowRight className="h-3 w-3" />
            </Link> */}
          </div>
          <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
            {data.expenses.slice(0, 6).map((e) => (
              <div key={e.id} className="flex items-center justify-between px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{e.merchant || "Dépense"}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(e.date))}
                  </p>
                </div>
                <span className="tabular-nums text-sm">{eur.format(Number(e.amount))}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-6 rounded-2xl bg-accent/40 border border-accent p-4 flex items-start gap-3">
        <TrendingUp className="h-5 w-5 text-accent-foreground mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-medium text-accent-foreground">Restez conscient·e</p>
          <p className="text-xs text-accent-foreground/80 mt-0.5">
            L'idée n'est pas de tout automatiser, mais de garder le contrôle, en douceur.
          </p>
        </div>
      </section>
    </AppShell>
  );
}

function QuickAction({ to, label, icon }: { to: string; label: string; icon: string }) {
  return (
    <Link
      to={to}
      className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center justify-center gap-1.5 hover:bg-secondary transition-colors"
    >
      <span className="text-xl text-primary">{icon}</span>
      <span className="text-xs font-medium">{label}</span>
    </Link>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { eur, currentMonth, monthLabel, todayISO } from "@/lib/format";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Plus, Repeat } from "lucide-react";

const CATEGORIES = [
  { id: "salary", label: "Salaire" },
  { id: "freelance", label: "Freelance" },
  { id: "benefits", label: "Aides / CAF" },
  { id: "rental", label: "Location" },
  { id: "investment", label: "Investissement" },
  { id: "other", label: "Autre" },
];

export const Route = createFileRoute("/_authenticated/revenues")({
  head: () => ({ meta: [{ title: "Revenus — Mindful Budget" }] }),
  component: Revenues,
});

function Revenues() {
  const qc = useQueryClient();
  const { month, year } = currentMonth();
  const [source, setSource] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("salary");
  const [date, setDate] = useState(todayISO());
  const [recurring, setRecurring] = useState(true);

  const { data: revenues } = useQuery({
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

  const add = useMutation({
    mutationFn: async () => {
      const amt = Number(amount.replace(",", "."));
      if (!amt || amt <= 0) throw new Error("Montant invalide");
      if (!source.trim()) throw new Error("Indiquez la source");
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("revenues").insert({
        user_id: u.user!.id,
        source: source.trim(),
        category,
        amount: amt,
        date,
        recurring,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Revenu ajouté");
      setSource(""); setAmount("");
      qc.invalidateQueries({ queryKey: ["revenues"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("revenues").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["revenues"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });

  const total = (revenues ?? []).reduce((s, r) => s + Number(r.amount), 0);
  const byCategory = new Map<string, number>();
  for (const r of revenues ?? []) {
    byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + Number(r.amount));
  }

  return (
    <AppShell subtitle={monthLabel(month, year)} title="Revenus">
      <section className="rounded-3xl bg-primary text-primary-foreground p-6 shadow-[var(--shadow-card)]">
        <p className="text-xs uppercase tracking-[0.18em] opacity-70">Revenu mensuel</p>
        <p className="font-display text-5xl mt-2">{eur.format(total)}</p>
        <p className="text-xs opacity-80 mt-1">{revenues?.length ?? 0} entrée(s)</p>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-card p-4 space-y-3">
        <h2 className="font-display text-lg">Ajouter un revenu</h2>
        <div>
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">Source</Label>
          <Input value={source} onChange={(e) => setSource(e.target.value)}
            placeholder="Ex : Salaire mars" className="mt-1.5 h-11 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Montant</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal" placeholder="0" className="mt-1.5 h-11 rounded-xl tabular-nums" />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 h-11 rounded-xl" />
          </div>
        </div>
        <div>
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">Catégorie</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" onClick={() => setCategory(c.id)}
                className={`px-3 h-9 rounded-full border text-xs ${
                  category === c.id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border hover:border-primary/40"
                }`}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} />
          <Repeat className="h-4 w-4 text-muted-foreground" />
          Revenu récurrent
        </label>
        <Button onClick={() => add.mutate()} disabled={add.isPending}
          className="w-full h-11 rounded-xl">
          <Plus className="h-4 w-4 mr-1" />
          {add.isPending ? "Ajout…" : "Ajouter"}
        </Button>
      </section>

      {byCategory.size > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-xl mb-3">Par catégorie</h2>
          <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
            {[...byCategory.entries()].map(([cat, amt]) => (
              <div key={cat} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm">{CATEGORIES.find((c) => c.id === cat)?.label ?? cat}</span>
                <span className="tabular-nums text-sm font-medium">{eur.format(amt)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {(revenues?.length ?? 0) > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-xl mb-3">Historique</h2>
          <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
            {revenues!.map((r) => (
              <div key={r.id} className="flex items-center justify-between px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{r.source}</p>
                  <p className="text-xs text-muted-foreground">
                    {CATEGORIES.find((c) => c.id === r.category)?.label ?? r.category} ·{" "}
                    {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(r.date))}
                    {r.recurring && " · récurrent"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-sm">{eur.format(Number(r.amount))}</span>
                  <button onClick={() => del.mutate(r.id)} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

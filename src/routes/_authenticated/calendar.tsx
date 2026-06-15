import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { eur, monthLabel } from "@/lib/format";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Repeat, Pin, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: "Calendrier — Mindful Budget" }] }),
  component: CalendarView,
});

function CalendarView() {
  const qc = useQueryClient();
  const today = new Date();
  const [cursor, setCursor] = useState({ month: today.getMonth() + 1, year: today.getFullYear() });
  const [selected, setSelected] = useState<string>(today.toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [isFixed, setIsFixed] = useState(false);

  const start = `${cursor.year}-${String(cursor.month).padStart(2, "0")}-01`;
  const end = new Date(cursor.year, cursor.month, 1).toISOString().slice(0, 10);

  const { data: expenses } = useQuery({
    queryKey: ["calendar-exp", cursor.month, cursor.year],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expenses")
        .select("id, amount, merchant, date, is_fixed, is_planned, recurring, category_id")
        .gte("date", start).lt("date", end)
        .order("date");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["categories-current", cursor.month, cursor.year],
    queryFn: async () => {
      const { data: b } = await supabase.from("budgets").select("id")
        .eq("month", cursor.month).eq("year", cursor.year).maybeSingle();
      if (!b) return [];
      const { data } = await supabase.from("budget_categories").select("*").eq("budget_id", b.id);
      return data ?? [];
    },
  });

  const [categoryId, setCategoryId] = useState<string | null>(null);

  const addPlanned = useMutation({
    mutationFn: async () => {
      const amt = Number(amount.replace(",", "."));
      if (!amt || amt <= 0) throw new Error("Montant invalide");
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("expenses").insert({
        user_id: u.user!.id,
        amount: amt,
        merchant: merchant.trim() || null,
        date: selected,
        category_id: categoryId,
        is_planned: new Date(selected) > today,
        is_fixed: isFixed,
        recurring: isFixed,
        source: "manual",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Ajouté au calendrier");
      setAmount(""); setMerchant("");
      qc.invalidateQueries({ queryKey: ["calendar-exp"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const grid = useMemo(() => buildGrid(cursor.year, cursor.month), [cursor]);

  const byDate = new Map<string, { total: number; fixed: boolean; planned: boolean; count: number }>();
  for (const e of expenses ?? []) {
    const k = e.date;
    const prev = byDate.get(k) ?? { total: 0, fixed: false, planned: false, count: 0 };
    byDate.set(k, {
      total: prev.total + Number(e.amount),
      fixed: prev.fixed || e.is_fixed,
      planned: prev.planned || e.is_planned,
      count: prev.count + 1,
    });
  }

  const dayItems = (expenses ?? []).filter((e) => e.date === selected);

  function shift(delta: number) {
    let m = cursor.month + delta, y = cursor.year;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setCursor({ month: m, year: y });
  }

  const todayStr = today.toISOString().slice(0, 10);

  return (
    <AppShell subtitle="Calendrier" title={monthLabel(cursor.month, cursor.year)}>
      <div className="flex items-center justify-between mb-3">
        <Button variant="ghost" size="icon" onClick={() => shift(-1)}><ChevronLeft className="h-4 w-4" /></Button>
        <span className="text-sm text-muted-foreground">Anticipez vos dépenses</span>
        <Button variant="ghost" size="icon" onClick={() => shift(1)}><ChevronRight className="h-4 w-4" /></Button>
      </div>

      <section className="rounded-2xl border border-border bg-card p-3">
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
          {["L","M","M","J","V","S","D"].map((d, i) => <div key={i}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {grid.map((d, i) => {
            if (!d) return <div key={i} />;
            const iso = `${cursor.year}-${String(cursor.month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const info = byDate.get(iso);
            const isToday = iso === todayStr;
            const isSel = iso === selected;
            const isFuture = new Date(iso) > today;
            return (
              <button
                key={i}
                onClick={() => setSelected(iso)}
                className={cn(
                  "aspect-square rounded-lg text-xs flex flex-col items-center justify-center gap-0.5 border transition-colors",
                  isSel ? "border-primary bg-primary/10" : "border-transparent",
                  isToday && !isSel && "border-primary/40",
                  !info && !isSel && "hover:bg-secondary",
                )}
              >
                <span className={cn("font-medium", isFuture && "text-muted-foreground")}>{d}</span>
                {info && (
                  <div className="flex gap-0.5 items-center">
                    <span className={cn(
                      "h-1 w-1 rounded-full",
                      info.planned ? "bg-accent-foreground/50" : "bg-primary",
                    )} />
                    {info.fixed && <Pin className="h-1.5 w-1.5 text-primary" />}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-display text-lg">
            {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(selected))}
          </h2>
          {dayItems.length > 0 && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {eur.format(dayItems.reduce((s, e) => s + Number(e.amount), 0))}
            </span>
          )}
        </div>
        {dayItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune dépense ce jour-là.</p>
        ) : (
          <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
            {dayItems.map((e) => (
              <div key={e.id} className="flex items-center justify-between px-4 py-3">
                <div className="min-w-0 flex items-center gap-2">
                  {e.is_fixed && <Pin className="h-3.5 w-3.5 text-primary" />}
                  {e.recurring && !e.is_fixed && <Repeat className="h-3.5 w-3.5 text-muted-foreground" />}
                  <div>
                    <p className="text-sm font-medium truncate">{e.merchant || "Dépense"}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.is_planned ? "Prévu" : "Réalisé"}
                      {e.is_fixed && " · fixe"}
                    </p>
                  </div>
                </div>
                <span className="tabular-nums text-sm">{eur.format(Number(e.amount))}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-card p-4 space-y-3">
        <h2 className="font-display text-lg">Ajouter au {new Date(selected).toLocaleDateString("fr-FR")}</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Montant</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal" placeholder="0" className="mt-1.5 h-11 rounded-xl tabular-nums" />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Commerçant</Label>
            <Input value={merchant} onChange={(e) => setMerchant(e.target.value)}
              placeholder="Ex : Loyer" className="mt-1.5 h-11 rounded-xl" />
          </div>
        </div>
        {(categories?.length ?? 0) > 0 && (
          <div>
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Catégorie</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {categories!.map((c) => (
                <button key={c.id} type="button" onClick={() => setCategoryId(c.id)}
                  className={cn("px-3 h-9 rounded-full border text-xs",
                    categoryId === c.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card border-border hover:border-primary/40")}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isFixed} onChange={(e) => setIsFixed(e.target.checked)} />
          <Pin className="h-4 w-4 text-primary" />
          Dépense fixe / récurrente
        </label>
        <Button onClick={() => addPlanned.mutate()} disabled={addPlanned.isPending} className="w-full h-11 rounded-xl">
          <Plus className="h-4 w-4 mr-1" />
          {addPlanned.isPending ? "Ajout…" : "Ajouter"}
        </Button>
      </section>
    </AppShell>
  );
}

function buildGrid(year: number, month: number): (number | null)[] {
  const first = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  // Monday-first
  const firstDayIdx = (first.getDay() + 6) % 7;
  const cells: (number | null)[] = Array(firstDayIdx).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

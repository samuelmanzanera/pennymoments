import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { currentMonth, eur, monthLabel } from "@/lib/format";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectValue, SelectTrigger } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: "Calendrier — Mindful Budget" }] }),
  component: CalendarView,
});

function CalendarView() {
  const queryClient = useQueryClient();
  const [addMonth, setAddMonth] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [recurring, setRecurring] = useState(false);

  const { month, year } = currentMonth();
  const [currentYear, setYear] = useState(year);

  const { data: expenses } = useQuery({
    queryKey: ["calendar-exp", currentYear],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expenses")
        .select("id, amount, merchant, notes, date, is_planned, category_id")
        .gte("date", `${currentYear}-01-01`)
        .lt("date", `${currentYear}-12-31`)
        .order("date");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: allCategories = [] } = useQuery({
    queryKey: ["categories", month, currentYear],
    queryFn: async () => {
      const { data: budget } = await supabase
        .from("budgets")
        .select("id")
        .eq("month", month)
        .eq("year", currentYear)
        .maybeSingle();
      if (!budget) return [];
      const { data } = await supabase
        .from("budget_categories")
        .select("*")
        .eq("budget_id", budget.id)
        .order("sort_order");
      return data ?? [];
    },
  });

  const addExpense = useMutation({
    mutationFn: async () => {
      const parsedAmount = Number(amount.replace(",", "."));
      if (!parsedAmount || parsedAmount <= 0) throw new Error("Montant invalide");
      if (!date || date.slice(0, 7) !== `${currentYear}-${String(addMonth).padStart(2, "0")}`) {
        throw new Error("La date doit être dans le mois sélectionné");
      }
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("Non connecté");

      const { error } = await supabase.from("expenses").insert({
        user_id: authData.user.id,
        amount: parsedAmount,
        merchant: merchant.trim() || null,
        notes: description.trim() || null,
        category_id: categoryId || null,
        date,
        source: "manual",
        recurring,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Dépense enregistrée");
      setAddMonth(null);
      setAmount("");
      setMerchant("");
      setDescription("");
      setCategoryId("");
      await queryClient.invalidateQueries({ queryKey: ["calendar-exp", currentYear] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["summary"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const categoriesById = new Map((allCategories ?? []).map((category) => [category.id, category.name]));
  const expensesByMonth = Array.from({ length: 12 }, (_, index) =>
    (expenses ?? []).filter((expense) => new Date(`${expense.date}T00:00:00`).getMonth() === index),
  );

  return (
    <AppShell subtitle="Calendrier annuel" title={String(currentYear)}>
      <div className="flex items-center justify-between mb-4">
        <Button variant="ghost" size="icon" aria-label="Année précédente" onClick={() => setYear(currentYear - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm text-muted-foreground">Dépenses de l'année</span>
        <Button variant="ghost" size="icon" aria-label="Année suivante" onClick={() => setYear(currentYear + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <section>
        <h2 className="mb-3 font-display text-xl">Dépenses par mois</h2>
        <div className="space-y-4">
          {expensesByMonth.map((monthExpenses, index) => {
            const month = index + 1;
            const total = monthExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
            return (
              <section key={month} aria-label={monthLabel(month, currentYear)} className="space-y-2">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg capitalize">
                    {new Intl.DateTimeFormat("fr-FR", { month: "long" }).format(new Date(currentYear, index, 1))}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs tabular-nums text-muted-foreground">{eur.format(total)}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const today = new Date();
                        const defaultDate = today.getFullYear() === currentYear && today.getMonth() === index
                          ? today.toISOString().slice(0, 10)
                          : `${currentYear}-${String(month).padStart(2, "0")}-01`;
                        setAddMonth(month);
                        setDate(defaultDate);
                        setCategoryId("");
                      }}
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Ajouter
                    </Button>
                  </div>
                </div>
                {monthExpenses.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
                    Aucune dépense ce mois-ci.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
                    {monthExpenses.map((expense) => (
                      <div key={expense.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{expense.notes || expense.merchant || "Dépense"}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {categoriesById.get(expense.category_id ?? "") ?? "Sans catégorie"}
                            {" · "}
                            {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(`${expense.date}T00:00:00`))}
                            {" · "}
                            {expense.is_planned ? "Prévu" : "Réalisé"}
                          </p>
                        </div>
                        <span className="shrink-0 tabular-nums text-sm">{eur.format(Number(expense.amount))}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </section>
      <Dialog open={addMonth !== null} onOpenChange={(open) => !open && setAddMonth(null)}>
        <DialogContent>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              addExpense.mutate();
            }}
          >
            <DialogHeader>
              <DialogTitle>
                Ajouter une dépense — {addMonth !== null ? monthLabel(addMonth, currentYear) : ""}
              </DialogTitle>
            </DialogHeader>
            <div>
              <Label htmlFor="calendar-expense-amount">Montant</Label>
              <Input
                id="calendar-expense-amount"
                required
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="calendar-expense-description">Description</Label>
              <Input
                id="calendar-expense-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ex. Courses hebdomadaires"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="calendar-expense-merchant">Commerçant</Label>
              <Input
                id="calendar-expense-merchant"
                value={merchant}
                onChange={(event) => setMerchant(event.target.value)}
                placeholder="Ex. Carrefour"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="calendar-expense-category">Catégorie</Label>
              <Select
                value={categoryId}
                onValueChange={setCategoryId}
              >
                <SelectTrigger id="calendar-expense-category-trigger" className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <SelectValue placeholder="Sélectionner une catégorie" />
                </SelectTrigger>

                <SelectContent>
                  {allCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Switch id="recurring" onCheckedChange={setRecurring} checked={recurring} />
              <Label htmlFor="recurring">
                Dépense récurrente
              </Label>
            </div>
            <div>
              <Label htmlFor="calendar-expense-date">Date</Label>
              <Input
                id="calendar-expense-date"
                required
                type="date"
                min={addMonth === null ? undefined : `${currentYear}-${String(addMonth).padStart(2, "0")}-01`}
                max={addMonth === null ? undefined : `${currentYear}-${String(addMonth).padStart(2, "0")}-${new Date(currentYear, addMonth, 0).getDate()}`}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-1"
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={addExpense.isPending}>
                {addExpense.isPending ? "Enregistrement…" : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

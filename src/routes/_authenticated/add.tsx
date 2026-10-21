import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { currentMonth, todayISO } from "@/lib/format";
import { toast } from "sonner";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Plus, Repeat } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/components/ui/field"


export const Route = createFileRoute("/_authenticated/add")({
  head: () => ({ meta: [{ title: "Ajouter une dépense — Mindful Budget" }] }),
  component: AddExpense,
});

function AddExpense() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { month, year } = currentMonth();
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [newCategoryName, setNewCategoryName] = useState("");

  const { data: categories } = useQuery({
    queryKey: ["categories", month, year],
    queryFn: async () => {
      const { data: budget } = await supabase
        .from("budgets")
        .select("id")
        .eq("month", month)
        .eq("year", year)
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

  const createCategory = useMutation({
    mutationFn: async () => {
      if (!newCategoryName.trim()) throw new Error("Nom de catégorie invalide");
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Non connecté");

      const { data: budget } = await supabase
        .from("budgets")
        .select("id")
        .eq("month", month)
        .eq("year", year)
        .maybeSingle();
      if (!budget) throw new Error("Budget introuvable");
      const { data: d, error } = await supabase
        .from("budget_categories")
        .insert({
          budget_id: budget.id,
          name: newCategoryName.trim(),
          sort_order: categories?.length ?? 0,
          user_id: u.user!.id
        })
        .select()
        .single();
      if (error) throw error;

      return d;
    },
    onSuccess: async (data) => {
      toast.success(`Catégorie "${data.name}" créée`);
      setCategoryId(data.id);
      setNewCategoryName("");
      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["categories", month, year] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const save = useMutation({
    mutationFn: async () => {
      const amt = Number(amount.replace(",", "."));
      if (!amt || amt <= 0) throw new Error("Montant invalide");
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("expenses").insert({
        user_id: u.user!.id,
        amount: amt,
        merchant: merchant.trim() || null,
        category_id: categoryId,
        date,
        notes: notes.trim() || null,
        source: "manual",
        recurring,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Dépense enregistrée");
      navigate({ to: "/dashboard" });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <AppShell subtitle="Nouvelle dépense" title="Ajouter">
      <div className="space-y-5">
        {/* Big amount */}
        <div className="rounded-3xl bg-card border border-border p-6 text-center shadow-[var(--shadow-soft)]">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">Montant</Label>
          <div className="mt-2 flex items-baseline justify-center gap-1">
            <input
              autoFocus
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="font-display text-6xl text-foreground bg-transparent border-0 outline-none text-center w-40 tabular-nums"
            />
            <span className="font-display text-3xl text-muted-foreground">€</span>
          </div>
        </div>

        {/* Categories */}
        <div>
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">Catégorie</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {(categories ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">Créez d'abord des catégories dans Budget.</p>
            )}
            {categories?.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryId(c.id)}
                className={cn(
                  "px-4 h-10 rounded-full border text-sm transition-all",
                  categoryId === c.id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border hover:border-primary/40",
                )}
              >
                {c.name}
              </button>
            ))}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center px-4 h-10 rounded-full border text-sm transition-all bg-white text-primary font-bold" type="button">
                  Ajouter <Plus />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-sm">
                <form onSubmit={(e) => {
                  e.preventDefault();
                  createCategory.mutate();
                }} className="flex flex-col gap-4 items-start">
                  <DialogHeader>
                    <DialogTitle>Ajouter une nouvelle catégorie</DialogTitle>
                  </DialogHeader>
                  <FieldGroup>
                    <Field>
                      <Label htmlFor="new-category">Nom de la catégorie</Label>
                      <Input id="new-category" name="name" onChange={(e) => setNewCategoryName(e.target.value)} value={newCategoryName} />
                    </Field>
                  </FieldGroup>
                  <DialogFooter className="flex flex-row justify-end gap-2">
                    <DialogClose asChild>
                      <Button variant="outline">Annuler</Button>
                    </DialogClose>
                    <Button type="submit">Sauvegarder</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Commerçant</Label>
            <Input
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder="Ex : Carrefour"
              className="mt-2 h-11 rounded-xl"
            />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Date</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-2 h-11 rounded-xl"
            />
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Switch id="recurring" onCheckedChange={setRecurring} checked={recurring} />
          <Label htmlFor="recurring">
            Revenu récurrent
          </Label>
        </div>

        <div>
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">Note (optionnel)</Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="mt-2 rounded-xl"
            placeholder="Un détail à se rappeler…"
          />
        </div>

        <Button
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="w-full h-12 rounded-xl text-base"
        >
          {save.isPending ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </div>
    </AppShell>
  );
}

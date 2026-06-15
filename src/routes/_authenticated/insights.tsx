import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { eur } from "@/lib/format";
import { Sparkles, RefreshCw } from "lucide-react";
import { generateWeeklyInsight } from "@/lib/ai.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/insights")({
  head: () => ({
    meta: [
      { title: "Bilan hebdomadaire — Mindful Budget" },
      { name: "description", content: "Votre résumé de la semaine, par votre coach IA." },
    ],
  }),
  component: InsightsPage,
});

function InsightsPage() {
  const generate = useServerFn(generateWeeklyInsight);

  const { data: latest, refetch } = useQuery({
    queryKey: ["latest-insight"],
    queryFn: async () => {
      const { data } = await supabase
        .from("ai_insights")
        .select("*")
        .order("week_start", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const run = useMutation({
    mutationFn: () => generate(),
    onSuccess: () => {
      refetch();
      toast.success("Bilan généré");
    },
    onError: (e: any) => toast.error(e?.message ?? "Erreur lors de la génération"),
  });

  const recs = (latest?.recommendations as string[] | null) ?? [];

  return (
    <AppShell subtitle="Bilan IA" title="Cette semaine">
      <div className="rounded-3xl bg-primary text-primary-foreground p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="h-4 w-4" />
          <span className="text-xs uppercase tracking-[0.18em] opacity-80">Résumé</span>
        </div>
        {latest ? (
          <p className="text-base leading-relaxed">{latest.summary}</p>
        ) : (
          <p className="text-base leading-relaxed opacity-90">
            Aucun bilan pour l'instant. Lancez votre premier résumé hebdomadaire ci-dessous.
          </p>
        )}
      </div>

      {recs.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-xl mb-3">Pistes douces</h2>
          <div className="space-y-2.5">
            {recs.map((r, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-4">
                <p className="text-sm leading-relaxed">{r}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6">
        <Button
          variant="outline"
          className="w-full h-12 rounded-xl"
          onClick={() => run.mutate()}
          disabled={run.isPending}
        >
          <RefreshCw className={run.isPending ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          {run.isPending ? "Génération en cours…" : "Générer un nouveau bilan"}
        </Button>
        <p className="text-xs text-muted-foreground text-center mt-3">
          Votre coach analyse vos 7 derniers jours en quelques secondes.
        </p>
      </div>

      <section className="mt-8 rounded-2xl bg-accent/40 border border-accent p-4">
        <p className="text-sm font-medium text-accent-foreground">L'IA est une compagne, pas un pilote</p>
        <p className="text-xs text-accent-foreground/80 mt-1">
          Aucune décision n'est prise à votre place — vous restez aux commandes.
        </p>
      </section>
    </AppShell>
  );
}

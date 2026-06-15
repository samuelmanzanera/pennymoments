import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText, Output } from "ai";
import { z } from "zod";

const InsightSchema = z.object({
  summary: z.string(),
  recommendations: z.array(z.string()).min(1).max(4),
});

export const generateWeeklyInsight = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY manquant");

    const { supabase, userId } = context;

    // Last 7 days of expenses
    const since = new Date();
    since.setDate(since.getDate() - 7);
    const sinceISO = since.toISOString().slice(0, 10);

    const { data: expenses } = await supabase
      .from("expenses")
      .select("amount, merchant, date, category_id, budget_categories(name)")
      .eq("user_id", userId)
      .gte("date", sinceISO);

    const prevSince = new Date();
    prevSince.setDate(prevSince.getDate() - 14);
    const { data: prevExpenses } = await supabase
      .from("expenses")
      .select("amount, category_id, budget_categories(name)")
      .eq("user_id", userId)
      .gte("date", prevSince.toISOString().slice(0, 10))
      .lt("date", sinceISO);

    const totalThis = (expenses ?? []).reduce((s: number, e: any) => s + Number(e.amount), 0);
    const totalPrev = (prevExpenses ?? []).reduce((s: number, e: any) => s + Number(e.amount), 0);

    const byCat = new Map<string, number>();
    for (const e of expenses ?? []) {
      const name = (e as any).budget_categories?.name ?? "Autre";
      byCat.set(name, (byCat.get(name) ?? 0) + Number(e.amount));
    }
    const topCats = [...byCat.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([n, v]) => `${n}: ${v.toFixed(0)} €`)
      .join(", ");

    const { createLovableAiGatewayProvider } = await import("@/lib/ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);

    const prompt = `Tu es un coach budgétaire bienveillant pour des familles. Réponds en français, ton chaleureux et simple, jamais culpabilisant. Pas de jargon financier.

Données des 7 derniers jours :
- Total dépensé : ${totalThis.toFixed(0)} €
- Total semaine précédente : ${totalPrev.toFixed(0)} €
- Top catégories : ${topCats || "aucune dépense"}

Génère :
1. Un résumé (2 phrases max) qui célèbre les bonnes habitudes et pointe gentiment ce qui mérite attention.
2. 2 à 3 recommandations concrètes et douces (une phrase chacune).`;

    const { experimental_output } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      experimental_output: Output.object({ schema: InsightSchema }),
      prompt,
    });

    const result = experimental_output as z.infer<typeof InsightSchema>;

    // Persist for the current week (Monday-based)
    const weekStart = new Date();
    const day = (weekStart.getDay() + 6) % 7;
    weekStart.setDate(weekStart.getDate() - day);
    const weekStartISO = weekStart.toISOString().slice(0, 10);

    await supabase.from("ai_insights").upsert(
      {
        user_id: userId,
        week_start: weekStartISO,
        summary: result.summary,
        recommendations: result.recommendations,
      },
      { onConflict: "user_id,week_start" },
    );

    return { ...result, weekStart: weekStartISO, totalThis, totalPrev };
  });

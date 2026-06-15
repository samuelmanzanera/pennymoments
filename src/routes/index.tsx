import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Sparkles, HeartHandshake, Wallet } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mindful Budget — Le budget familial, en douceur" },
      {
        name: "description",
        content:
          "Mindful Budget aide les familles à rester conscientes de leurs dépenses sans tableurs ni jargon. Suivi simple, rappels bienveillants, résumés hebdomadaires.",
      },
      { property: "og:title", content: "Mindful Budget — Le budget familial, en douceur" },
      { property: "og:description", content: "Un compagnon financier pour les familles." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen flex flex-col bg-background px-6 safe-top safe-bottom">
      <header className="pt-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="font-display text-lg">Mindful Budget</span>
        </div>
        <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground">
          Se connecter
        </Link>
      </header>

      <main className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full py-12">
        <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground mb-4">
          Un compagnon financier pour les familles
        </p>
        <h1 className="font-display text-5xl leading-[1.05] text-foreground">
          Le budget familial,
          <br />
          <span className="text-primary">en douceur.</span>
        </h1>
        <p className="mt-5 text-base text-muted-foreground leading-relaxed">
          Pas de tableurs, pas de jargon. Juste quelques gestes par jour pour rester
          conscient·e de vos dépenses — et un coach IA bienveillant pour vous accompagner.
        </p>

        <div className="mt-10 grid gap-3">
          <Feature
            icon={Wallet}
            title="Saisie en 3 secondes"
            text="Ajoutez une dépense plus vite que de ranger votre porte-monnaie."
          />
          <Feature
            icon={Sparkles}
            title="Bilan hebdo par l'IA"
            text="Un résumé chaleureux chaque semaine, sans culpabilisation."
          />
          <Feature
            icon={HeartHandshake}
            title="Pensé pour les parents"
            text="Mobile-first, à une main, sans complexité bancaire."
          />
        </div>

        <div className="mt-10 flex flex-col gap-3">
          <Button asChild className="h-12 rounded-xl text-base">
            <Link to="/auth">Commencer gratuitement</Link>
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            Gratuit pendant la beta — aucune carte requise.
          </p>
        </div>
      </main>
    </div>
  );
}

function Feature({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="font-medium text-sm text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{text}</p>
      </div>
    </div>
  );
}

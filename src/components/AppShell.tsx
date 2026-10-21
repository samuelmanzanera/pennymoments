import { Link, useLocation } from "@tanstack/react-router";
import { Home, Wallet, Plus, Sparkles, Settings, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

function NavItem({
  to,
  icon: Icon,
  label,
  active,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors",
        active ? "text-primary" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className={cn("h-5 w-5", active && "stroke-[2.4]")} />
      <span>{label}</span>
    </Link>
  );
}

export function AppShell({
  children,
  title,
  subtitle,
  action,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="safe-top px-5 pt-6 pb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {subtitle && (
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-1">
              {subtitle}
            </p>
          )}
          {title && (
            <h1 className="font-display text-3xl leading-tight text-foreground">{title}</h1>
          )}
        </div>
        {action}
      </header>
      <main className="flex-1 px-5 pb-32">{children}</main>
      <nav className="fixed bottom-0 inset-x-0 mx-auto max-w-md border-t border-border bg-surface-elevated/95 backdrop-blur-md safe-bottom flex items-stretch px-2 py-2">
        <NavItem to="/dashboard" icon={Home} label="Accueil" active={pathname === "/dashboard"} />
        <NavItem to="/budget" icon={Wallet} label="Budget" active={pathname === "/budget"} />
        <Link to="/add" className="flex flex-1 flex-col items-center justify-center gap-1 py-1">
          <span className="flex h-12 w-12 -mt-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-card)] ring-4 ring-background">
            <Plus className="h-6 w-6" />
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">Ajouter</span>
        </Link>
        <NavItem to="/insights" icon={Sparkles} label="Bilan" active={pathname === "/insights"} />
        <NavItem
          to="/settings"
          icon={Settings}
          label="Paramètres"
          active={pathname === "/settings"}
        />
      </nav>
    </div>
  );
}

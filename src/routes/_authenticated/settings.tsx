import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { deleteAccount } from "@/lib/account.functions";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { KeyRound, LogOut, Mail, ShieldAlert, UserRound } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Paramètres — Mindful Budget" },
      { name: "description", content: "Gérez votre compte Mindful Budget." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const removeAccount = useServerFn(deleteAccount);
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  const { data: user, isLoading } = useQuery({
    queryKey: ["account-user"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return data.user;
    },
  });

  const saveProfile = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Votre session a expiré. Reconnectez-vous.");
      const nextName = (name ?? user.user_metadata?.full_name ?? "").trim();
      if (!nextName) throw new Error("Indiquez votre nom.");
      const nextEmail = (email ?? user.email ?? "").trim();
      if (!nextEmail) throw new Error("Indiquez votre adresse e-mail.");

      const emailChanged = nextEmail.toLowerCase() !== user.email?.toLowerCase();
      const { data, error } = await supabase.auth.updateUser({
        ...(emailChanged ? { email: nextEmail } : {}),
        data: { ...user.user_metadata, full_name: nextName },
      });
      if (error) throw error;

      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ id: user.id, name: nextName }, { onConflict: "id" });
      if (profileError) throw profileError;
      return { emailChanged, updatedUser: data.user };
    },
    onSuccess: ({ emailChanged, updatedUser }) => {
      setName(updatedUser.user_metadata?.full_name ?? "");
      setEmail(updatedUser.email ?? "");
      queryClient.setQueryData(["account-user"], updatedUser);
      toast.success(
        emailChanged
          ? "Profil mis à jour. Confirmez votre nouvelle adresse e-mail depuis votre boîte de réception."
          : "Profil mis à jour.",
      );
    },
    onError: (error) => toast.error(error.message),
  });

  const changePassword = useMutation({
    mutationFn: async () => {
      if (newPassword.length < 6)
        throw new Error("Le mot de passe doit contenir au moins 6 caractères.");
      if (newPassword !== confirmPassword)
        throw new Error("Les mots de passe ne correspondent pas.");
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
    },
    onSuccess: () => {
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Mot de passe modifié.");
    },
    onError: (error) => toast.error(error.message),
  });

  const signOut = useMutation({
    mutationFn: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    },
    onSuccess: () => {
      navigate({ to: "/auth", replace: true });
      toast.success("À bientôt 👋");
    },
    onError: (error) => toast.error(error.message),
  });

  const accountDeletion = useMutation({
    mutationFn: () => removeAccount(),
    onSuccess: async () => {
      setDeleteDialogOpen(false);
      const { error } = await supabase.auth.signOut({ scope: "local" });
      queryClient.clear();
      navigate({ to: "/auth", replace: true });
      if (error) {
        toast.error(`Compte supprimé, mais la déconnexion a échoué : ${error.message}`);
      } else {
        toast.success("Votre compte a été supprimé.");
      }
    },
    onError: (error) => toast.error(error.message),
  });

  const currentName =
    name ??
    user?.user_metadata?.full_name ??
    user?.user_metadata?.name ??
    user?.email?.split("@")[0] ??
    "";
  const currentEmail = email ?? user?.email ?? "";
  const profileChanged =
    currentName.trim() !==
      (user?.user_metadata?.full_name ??
        user?.user_metadata?.name ??
        user?.email?.split("@")[0] ??
        "") || currentEmail.trim().toLowerCase() !== (user?.email ?? "").toLowerCase();

  return (
    <AppShell subtitle="Votre espace" title="Paramètres">
      <div className="space-y-5">
        <section className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg">Mon compte</h2>
              <p className="text-xs text-muted-foreground">Vos informations personnelles</p>
            </div>
          </div>

          {isLoading ? (
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
          ) : (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                saveProfile.mutate();
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="account-name">Nom</Label>
                <Input
                  id="account-name"
                  autoComplete="name"
                  value={currentName}
                  onChange={(event) => setName(event.target.value)}
                  className="h-11 rounded-xl"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="account-email">Adresse e-mail</Label>
                <Input
                  id="account-email"
                  type="email"
                  autoComplete="email"
                  value={currentEmail}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-11 rounded-xl"
                  required
                />
              </div>
              <Button
                type="submit"
                className="h-11 w-full rounded-xl"
                disabled={!profileChanged || saveProfile.isPending}
              >
                {saveProfile.isPending ? "Enregistrement…" : "Enregistrer"}
              </Button>
            </form>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/50 text-accent-foreground">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg">Mot de passe</h2>
              <p className="text-xs text-muted-foreground">
                Choisissez un nouveau mot de passe sécurisé
              </p>
            </div>
          </div>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              changePassword.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="new-password">Nouveau mot de passe</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="h-11 rounded-xl"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirmer le mot de passe</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="h-11 rounded-xl"
                required
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              className="h-11 w-full rounded-xl"
              disabled={changePassword.isPending}
            >
              {changePassword.isPending ? "Modification…" : "Modifier le mot de passe"}
            </Button>
          </form>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
              <Mail className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg">E-mails du compte</h2>
              <p className="text-xs text-muted-foreground">
                Une confirmation sera envoyée à la nouvelle adresse.
              </p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Adresse actuelle :{" "}
            <span className="font-medium text-foreground">{user?.email ?? "…"}</span>
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Pour modifier votre adresse, mettez-la à jour dans « Mon compte » puis enregistrez.
          </p>
        </section>

        <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full rounded-xl"
            onClick={() => signOut.mutate()}
            disabled={signOut.isPending}
          >
            <LogOut className="h-4 w-4" />
            {signOut.isPending ? "Déconnexion…" : "Se déconnecter"}
          </Button>
          <div className="border-t border-border pt-3">
            <div className="mb-3 flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
              <div>
                <h2 className="text-sm font-medium text-destructive">Zone sensible</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  La suppression de votre compte est définitive. Vos budgets et données associés
                  seront supprimés.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="destructive"
              className="h-11 w-full rounded-xl"
              onClick={() => setDeleteDialogOpen(true)}
            >
              Supprimer mon compte
            </Button>
          </div>
        </section>
      </div>

      <AlertDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!accountDeletion.isPending) {
            setDeleteDialogOpen(open);
            if (!open) setDeleteConfirmation("");
          }
        }}
      >
        <AlertDialogContent className="max-w-sm rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer définitivement votre compte ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action supprimera votre compte et vos données budgétaires. Pour confirmer,
              saisissez SUPPRIMER.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="delete-confirmation">Confirmation</Label>
            <Input
              id="delete-confirmation"
              value={deleteConfirmation}
              onChange={(event) => setDeleteConfirmation(event.target.value)}
              className="h-11 rounded-xl"
              autoComplete="off"
              autoCapitalize="characters"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={accountDeletion.isPending}>Annuler</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteConfirmation !== "SUPPRIMER" || accountDeletion.isPending}
              onClick={() => accountDeletion.mutate()}
            >
              {accountDeletion.isPending ? "Suppression…" : "Supprimer définitivement"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Modal, Text, TextInput, View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Input, SwitchRow } from "@/components/ui";
import { errorMessage } from "@/lib/voice/engine";
import { supabase } from "@/lib/supabase";
import { exitGuestMode, isGuest } from "@/lib/guest";
import {
  disableWeeklyReminder,
  enableWeeklyReminder,
  isReminderEnabled,
} from "@/lib/notifications";
import { isPasskeySupported, registerPasskey as runPasskeyRegistration } from "@/lib/passkey";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

export default function SettingsScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const updateProfileName = useStore((s) => s.updateProfileName);
  const restoreDemo = useStore((s) => s.restoreDemo);
  const clearAll = useStore((s) => s.clearAll);

  const passkeyReady = useMemo(() => isPasskeySupported(), []);
  const [guest, setGuest] = useState(false);
  useEffect(() => {
    isGuest().then(setGuest);
  }, []);

  const signOut = () => {
    supabase.auth.signOut();
  };

  const goCreateAccount = async () => {
    await exitGuestMode();
    router.replace("/login");
  };

  const [reminderEnabled, setReminderEnabled] = useState(false);
  useEffect(() => {
    isReminderEnabled().then(setReminderEnabled);
  }, []);

  const toggleReminder = async (value: boolean) => {
    setReminderEnabled(value); // optimistic; reverted below if refused
    if (value) {
      const granted = await enableWeeklyReminder(data);
      if (!granted) {
        setReminderEnabled(false);
        Alert.alert(
          "Notification refusée",
          "Autorisez les notifications pour PennyMoments dans les réglages iOS, puis réessayez.",
        );
      }
    } else {
      await disableWeeklyReminder();
    }
  };

  const registerPasskey = async () => {
    try {
      const result = await runPasskeyRegistration();
      if (result?.error) throw result.error;
      Alert.alert("Passkey enregistrée", "Vous pourrez vous connecter avec Face ID / empreinte.");
    } catch (e: unknown) {
      Alert.alert("Passkey indisponible", errorMessage(e) ?? "Réessayez plus tard.");
    }
  };

  const [name, setName] = useState(data.profile.name);
  const [saved, setSaved] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  const profileChanged = name.trim() !== data.profile.name;

  const saveProfile = () => {
    if (!name.trim()) return;
    updateProfileName(name.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <AppShell subtitle="Votre espace" title="Paramètres">
      <View style={{ gap: 20 }}>
        {/* Mon compte */}
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: t.primarySoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="person-outline" size={20} color={t.primary} />
            </View>
            <View>
              <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}>
                Mon compte
              </Text>
              <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 2 }}>
                Vos informations personnelles
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 13, color: t.foreground, marginBottom: 6 }}>Nom</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            style={{
              height: 44,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: t.input,
              backgroundColor: t.background,
              paddingHorizontal: 14,
              fontSize: 15,
              color: t.foreground,
            }}
          />
          <Button
            label={saved ? "Enregistré ✓" : "Enregistrer"}
            onPress={saveProfile}
            disabled={!profileChanged || !name.trim()}
            style={{ marginTop: 12, alignSelf: "stretch" }}
          />
          <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 12, lineHeight: 17 }}>
            Version locale : vos données restent sur cet appareil, sans compte.
          </Text>
        </Card>

        {/* Compte Supabase */}
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: t.accentSoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="finger-print-outline" size={20} color={t.accentForeground} />
            </View>
            <View>
              <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}>
                Sécurité
              </Text>
              <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 2 }}>
                Passkey et déconnexion
              </Text>
            </View>
          </View>
          <View style={{ gap: 10 }}>
            {guest ? (
              <>
                <Button
                  label="Créer un compte (ou se connecter)"
                  onPress={goCreateAccount}
                  style={{ alignSelf: "stretch" }}
                />
                <Text style={{ fontSize: 12, color: t.mutedForeground, lineHeight: 17 }}>
                  Mode local : vos données restent sur cet appareil. Un compte permet plus tard la
                  synchronisation entre membres de la famille — rien d'autre ne change.
                </Text>
              </>
            ) : (
              <>
                <Button
                  label="Ajouter une clé d'accès (passkey)"
                  variant="outline"
                  onPress={registerPasskey}
                  disabled={!passkeyReady}
                  style={{ alignSelf: "stretch" }}
                />
                <Button
                  label="Se déconnecter"
                  variant="outline"
                  onPress={signOut}
                  style={{ alignSelf: "stretch" }}
                />
              </>
            )}
          </View>
          <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 12, lineHeight: 17 }}>
            La clé d'accès stocke la connexion sur cet appareil (Face ID / empreinte), liée à
            pennymoments.com. Aucun mot de passe.
          </Text>
        </Card>

        {/* Rappel hebdomadaire */}
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: t.successSoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="notifications-outline" size={20} color={t.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}>
                Rappel hebdomadaire
              </Text>
              <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 2 }}>
                Dimanche 20 h 30, une seule notification
              </Text>
            </View>
            <SwitchRow label="" value={reminderEnabled} onChange={toggleReminder} />
          </View>
          <Text style={{ fontSize: 12, color: t.mutedForeground, lineHeight: 17 }}>
            {reminderEnabled
              ? "Le dimanche soir, votre bilan de la semaine s'affiche — avec la leçon si vous ne l'avez pas encore lue."
              : "Activez pour recevoir votre bilan de la semaine, le dimanche soir, en douceur. Rien d'autre, jamais."}
          </Text>
        </Card>

        {/* Données */}
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: t.secondary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="server-outline" size={20} color={t.secondaryForeground} />
            </View>
            <View>
              <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}>
                Vos données
              </Text>
              <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 2 }}>
                {data.expenses.length} dépense(s) · {data.revenues.length} revenu(s)
              </Text>
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <Button
              label="Restaurer les données de démonstration"
              variant="outline"
              onPress={restoreDemo}
              style={{ alignSelf: "stretch" }}
            />
            <Button
              label="Repartir de zéro"
              variant="outline"
              onPress={clearAll}
              style={{ alignSelf: "stretch" }}
            />
          </View>
        </Card>

        {/* Zone sensible */}
        <Card>
          <Button
            label="Effacer définitivement les données"
            variant="destructive"
            onPress={() => {
              setDeleteDialogOpen(true);
              setDeleteConfirmation("");
            }}
            style={{ alignSelf: "stretch" }}
          />
          <View style={{ flexDirection: "row", gap: 12, marginTop: 14 }}>
            <Ionicons
              name="alert-circle-outline"
              size={20}
              color={t.destructive}
              style={{ marginTop: 2 }}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: "500", color: t.destructive }}>
                Zone sensible
              </Text>
              <Text
                style={{ fontSize: 12, color: t.mutedForeground, marginTop: 4, lineHeight: 17 }}
              >
                La suppression de vos données est définitive. Tous vos budgets, dépenses et revenus
                seront effacés.
              </Text>
            </View>
          </View>
        </Card>

        <Text style={{ textAlign: "center", fontSize: 12, color: t.mutedForeground, marginTop: 8 }}>
          PennyMoments · Mindful Budget 🌿
        </Text>
      </View>

      {/* Delete confirmation dialog */}
      <Modal
        visible={deleteDialogOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteDialogOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.45)",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <View
            style={{
              width: "100%",
              maxWidth: 380,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: t.border,
              backgroundColor: t.card,
              padding: 20,
            }}
          >
            <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}>
              Supprimer définitivement vos données ?
            </Text>
            <Text style={{ fontSize: 13, color: t.mutedForeground, marginTop: 8, lineHeight: 19 }}>
              Cette action effacera tous vos budgets, dépenses et revenus de cet appareil. Pour
              confirmer, saisissez SUPPRIMER.
            </Text>
            <Text style={{ fontSize: 13, color: t.foreground, marginTop: 14, marginBottom: 6 }}>
              Confirmation
            </Text>
            <Input
              value={deleteConfirmation}
              onChangeText={setDeleteConfirmation}
              autoCapitalize="characters"
              autoComplete="off"
            />
            <View
              style={{ marginTop: 18, flexDirection: "row", justifyContent: "flex-end", gap: 10 }}
            >
              <Button
                label="Annuler"
                variant="outline"
                onPress={() => setDeleteDialogOpen(false)}
              />
              <Button
                label="Supprimer définitivement"
                variant="destructive"
                disabled={deleteConfirmation !== "SUPPRIMER"}
                onPress={() => {
                  clearAll();
                  setDeleteDialogOpen(false);
                  setName("");
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </AppShell>
  );
}

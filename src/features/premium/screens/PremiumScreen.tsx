import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Check, ChevronRight, Crown, Lock } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card, HeroCard, Screen, Title } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { usePalette } from "../../../theme/usePalette";
import { PREMIUM_FEATURES, getPremiumFeatureById, type PremiumFeature } from "../catalog";
import { BillingUnavailableError, hasVerifiedPremiumAccess, manageSubscription, purchaseSubscription, restoreSubscription } from "../billingService";
import { usePremiumAccess } from "../usePremiumAccess";
import { ui } from "../premiumStyles";
import { PremiumFeatureModal } from "../components/PremiumFeatureModal";
import { PremiumPlanFooter } from "../components/PremiumPlanFooter";

const FEATURES = PREMIUM_FEATURES;
const COLUMNS = 2;
const ROWS: (PremiumFeature | null)[][] = Array.from({ length: Math.ceil(FEATURES.length / COLUMNS) }, (_, row) => {
  const items: (PremiumFeature | null)[] = FEATURES.slice(row * COLUMNS, (row + 1) * COLUMNS);
  while (items.length < COLUMNS) items.push(null);
  return items;
});

export function PremiumScreen() {
  const palette = usePalette();
  const { showMessage } = useFeedback();
  const access = usePremiumAccess();
  const { plans, status, loading, error, hasPremiumAccess } = access;
  const params = useLocalSearchParams<{ lockedFeature?: string | string[] }>();
  const lockedFeatureId = Array.isArray(params.lockedFeature) ? params.lockedFeature[0] : params.lockedFeature;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feature, setFeature] = useState<PremiumFeature | null>(null);
  const [busy, setBusy] = useState(false);
  const selected = plans.find((plan) => plan.productId === selectedId) ?? plans[0];
  const contextualFeature = getPremiumFeatureById(lockedFeatureId);

  const closeSheet = () => setFeature(null);
  const openTool = (route: string) => { closeSheet(); router.push(route as never); };

  const buy = async () => {
    if (!selected || busy) return;
    setBusy(true);
    try {
      const result = await purchaseSubscription(selected.productId);
      if (hasVerifiedPremiumAccess(result)) {
        if (contextualFeature) router.replace(contextualFeature.route as never);
      } else {
        showMessage({ title: "Purchase pending verification", message: "Premium features stay locked until the provider verifies the subscription.", variant: "info" });
      }
    } catch (cause) {
      showMessage({
        title: cause instanceof BillingUnavailableError ? "Billing unavailable" : "Purchase could not be completed",
        message: cause instanceof BillingUnavailableError ? "Subscription billing is not configured for this app build. No charge was made." : "The purchase could not be confirmed. Premium remains locked.",
        variant: "info",
      });
    } finally {
      setBusy(false);
    }
  };

  const restorePurchase = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await restoreSubscription();
      if (hasVerifiedPremiumAccess(result)) {
        if (contextualFeature) router.replace(contextualFeature.route as never);
      } else {
        showMessage({ title: "No verified subscription", message: "Premium access was not restored. Features remain locked.", variant: "info" });
      }
    } catch (cause) {
      showMessage({
        title: cause instanceof BillingUnavailableError ? "Restore unavailable" : "Restore could not be completed",
        message: cause instanceof BillingUnavailableError ? "Subscription restore is not configured for this app build." : "A verified subscription could not be restored. Premium remains locked.",
        variant: "info",
      });
    } finally {
      setBusy(false);
    }
  };

  const managePlan = async () => {
    try { await manageSubscription(); } catch { showMessage({ title: "Billing unavailable", message: "Subscription billing is not configured for this app build.", variant: "info" }); }
  };

  const isActive = status === "active" && hasPremiumAccess;
  const statusLabel = loading ? "Checking subscription…" : error ? "Subscription status could not be checked. Premium stays locked." : isActive ? "Premium is active" : status === "expired" ? "Your verified subscription has expired." : status === "pending" ? "A purchase is pending verification. Features stay locked until confirmed." : status === "free" ? "No active Premium subscription." : "Billing is not configured. Premium features remain locked.";

  return (
    <Screen scroll={false}>
      <View style={ui.header}><Title title="Premium" back fallback="/(tabs)" /></View>
      <ScrollView style={ui.flex} contentContainerStyle={ui.content} alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>
        <HeroCard style={ui.hero}>
          <View style={ui.crownRing}><View style={ui.crown}><Crown size={26} color={palette.colors.primary} /></View></View>
          <Text style={ui.eyebrow}>PREMIUM</Text>
          <Text style={ui.heroTitle}>Finora Premium</Text>
          <Text style={ui.subtitle}>{FEATURES.length} tools that use your saved financial activity</Text>
        </HeroCard>
        <Card style={ui.statusCard}>
          <View style={[ui.statusDot, isActive ? ui.statusDotActive : ui.statusDotIdle]} />
          <View style={ui.statusBody}>
            <Text style={ui.statusTitle}>Subscription status</Text>
            <Text style={ui.statusText}>{statusLabel}</Text>
            {hasPremiumAccess && access.expiresAt ? <Text style={ui.statusMeta}>Access through {new Date(access.expiresAt).toLocaleDateString()}{access.willRenew === false ? " · Renewal is off" : ""}</Text> : null}
          </View>
        </Card>
        {contextualFeature ? (
          <Pressable accessibilityRole="button" onPress={() => setFeature(contextualFeature)} style={({ pressed }) => pressed && ui.pressed}>
            <Card style={ui.contextCard}>
              <View style={ui.contextIcon}><contextualFeature.icon size={20} color={palette.colors.primary} /></View>
              <View style={ui.contextText}>
                <Text style={ui.statusTitle}>Unlock {contextualFeature.name}</Text>
                <Text style={ui.statusText} numberOfLines={2}>{contextualFeature.description}</Text>
              </View>
              <ChevronRight size={18} color={palette.colors.textMuted} />
            </Card>
          </Pressable>
        ) : null}
        <Card style={ui.benefits}>
          <Text style={ui.cardHeading}>What Premium includes</Text>
          {[`Access to all ${FEATURES.length} included features after subscription verification.`, "Spending, budget and cash-flow tools use the financial records saved in Finora.", "Receipt Capture saves a photo with details you enter; automatic OCR is unavailable."].map((benefit) => (
            <View key={benefit} style={ui.benefitRow}>
              <View style={ui.benefitMark}><Check size={12} color={palette.colors.primary} /></View>
              <Text style={ui.benefitText}>{benefit}</Text>
            </View>
          ))}
        </Card>
        <View style={ui.sectionHeading}>
          <Text style={ui.sectionTitle}>All features</Text>
          <View style={ui.countBadge}><Text style={ui.countText}>{FEATURES.length}</Text></View>
        </View>
        <View style={ui.grid}>
          {ROWS.map((row, rowIndex) => (
            <View key={`row-${rowIndex}`} style={ui.gridRow}>
              {row.map((item, colIndex) => {
                if (!item) return <View key={`empty-${rowIndex}-${colIndex}`} style={ui.tilePress} pointerEvents="none" />;
                const Icon = item.icon;
                return (
                  <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name}, show details`} onPress={() => setFeature(item)} style={({ pressed }) => [ui.tilePress, pressed && ui.tilePressed]}>
                    <Card style={ui.tile}>
                      <View style={ui.tileTop}>
                        <View style={ui.iconBox}><Icon size={20} color={palette.colors.primary} /></View>
                        {!hasPremiumAccess ? <View style={ui.lock}><Lock size={12} color={palette.colors.textMuted} /></View> : <ChevronRight size={16} color={palette.colors.textMuted} />}
                      </View>
                      <Text style={ui.tileTitle} numberOfLines={1}>{item.name}</Text>
                      <Text style={ui.tileDescription} numberOfLines={2}>{item.description}</Text>
                    </Card>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
      <PremiumPlanFooter hasPremiumAccess={hasPremiumAccess} plans={plans} selected={selected} busy={busy} loading={loading} onSelectPlan={setSelectedId} onBuy={buy} onRestore={restorePurchase} onManage={managePlan} />
      <PremiumFeatureModal feature={feature} hasPremiumAccess={hasPremiumAccess} onClose={closeSheet} onOpenTool={openTool} />
    </Screen>
  );
}

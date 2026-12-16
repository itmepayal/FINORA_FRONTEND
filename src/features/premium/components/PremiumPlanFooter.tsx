import { Pressable, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card } from "../../../components/ui";
import type { SubscriptionPlan } from "../billingService";
import { sheetUi as ui } from "../premiumSheetStyles";

export function PremiumPlanFooter({
  hasPremiumAccess,
  plans,
  selected,
  busy,
  loading,
  onSelectPlan,
  onBuy,
  onRestore,
  onManage,
}: {
  hasPremiumAccess: boolean;
  plans: readonly SubscriptionPlan[];
  selected?: SubscriptionPlan;
  busy: boolean;
  loading: boolean;
  onSelectPlan: (productId: string) => void;
  onBuy: () => void;
  onRestore: () => void;
  onManage: () => void;
}) {
  return (
    <View style={ui.footer}>
      {hasPremiumAccess ? (
        <Action title={busy ? "Please wait…" : "Manage subscription"} disabled={busy} onPress={onManage} />
      ) : (
        <>
          {plans.length > 0 ? (
            <View style={ui.plans}>
              {plans.map((plan) => {
                const active = plan.productId === selected?.productId;
                return (
                  <Pressable key={plan.productId} accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={() => onSelectPlan(plan.productId)} style={ui.planPress}>
                    <Card style={[ui.plan, active && ui.planActive]}>
                      <View style={ui.planTop}>
                        <Text style={ui.planTitle} numberOfLines={1}>{plan.title}</Text>
                        <View style={[ui.radio, active && ui.radioActive]}>{active ? <View style={ui.radioDot} /> : null}</View>
                      </View>
                      <Text style={ui.price}>{plan.localizedPrice}</Text>
                      <Text style={ui.caption}>{plan.billingPeriod}</Text>
                    </Card>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View accessible accessibilityState={{ disabled: true }} style={ui.soon}>
              <Text style={ui.soonText}>Plans unavailable in this build</Text>
            </View>
          )}
          {selected ? <Action title={busy ? "Please wait…" : "Subscribe"} disabled={busy || loading} onPress={onBuy} /> : null}
          {selected?.renewalDisclosure ? <Text style={ui.note}>{selected.renewalDisclosure}</Text> : null}
          <Pressable accessibilityRole="button" disabled={busy} onPress={onRestore} style={({ pressed }) => [ui.restore, pressed && ui.pressed]}>
            <Text style={ui.restoreText}>Restore purchase</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

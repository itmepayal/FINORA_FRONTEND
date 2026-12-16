import { Pressable, View } from "react-native";
import { ArrowUpRight, CircleAlert, LockKeyhole, MessageCircle, Sparkles } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card, HeroCard, Screen, Title } from "../../../components/ui";
import { PREMIUM_FEATURES } from "../../premium/catalog";
import { usePremiumFeatureNavigation } from "../../premium/usePremiumFeatureNavigation";
import { colors } from "../../../theme";
import { planStyles as styles } from "../planStyles";

const FEATURES = [...PREMIUM_FEATURES];
const UNAVAILABLE_FEATURES = new Set(["voice-expense", "bank-sms-import"]);

export function PlanScreen() {
  const { access, navigateToFeature } = usePremiumFeatureNavigation();
  const openFeature = (feature: (typeof FEATURES)[number]) => { void navigateToFeature(feature); };
  const exploreAssistant = () => {
    const assistant = PREMIUM_FEATURES.find((feature) => feature.id === "finance-assistant");
    if (assistant) navigateToFeature(assistant);
  };

  return (
    <Screen>
      <Title title="Finora AI" subtitle="On-device insights from your saved activity" />
      <HeroCard style={styles.hero}>
        <View pointerEvents="none" style={styles.glowLarge} />
        <View pointerEvents="none" style={styles.glowSmall} />
        <View style={styles.heroTop}>
          <View style={styles.heroIcon}><Sparkles size={22} color={colors.primary} /></View>
          <View style={styles.eyebrowPill}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrow}>FINORA INTELLIGENCE</Text>
          </View>
        </View>
        <Text style={styles.heroTitle}>Meet your AI money assistant</Text>
        <Text style={styles.description}>
          Explore local calculations based on your saved financial activity. A remote AI model is not connected.
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Explore AI Features" onPress={exploreAssistant} style={({ pressed }) => [styles.exploreButton, pressed && styles.pressed]}>
          <MessageCircle size={18} color={colors.onPrimary} />
          <Text style={styles.exploreText}>Explore AI Features</Text>
        </Pressable>
      </HeroCard>

      <View style={styles.sectionHeading}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>AI features</Text>
          <View style={styles.countPill}><Text style={styles.countText}>{FEATURES.length}</Text></View>
        </View>
        <Text style={styles.sectionSubtitle}>Tools connected to your Finora activity</Text>
      </View>

      <View style={styles.featureGrid}>
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          const unavailable = UNAVAILABLE_FEATURES.has(feature.id);
          const showUnavailable = !access.loading && unavailable;
          const showPremium = !access.loading && !unavailable && !access.hasPremiumAccess;
          return (
            <Pressable key={feature.id} accessibilityRole="button" accessibilityLabel={`${feature.name}. ${feature.description}`} onPress={() => openFeature(feature)} style={({ pressed }) => [styles.featurePress, unavailable && styles.unavailableCard, pressed && styles.pressed]}>
              <Card style={styles.featureCard}>
                <View style={styles.cardTop}>
                  <View style={[styles.featureIcon, unavailable && styles.featureIconMuted]}>
                    <Icon size={20} color={unavailable ? colors.textMuted : colors.primary} />
                  </View>
                  {!unavailable ? <View style={styles.arrowWrap}><ArrowUpRight size={14} color={colors.textMuted} /></View> : null}
                </View>
                <View style={styles.textBlock}>
                  <Text style={styles.featureTitle} numberOfLines={2}>{feature.name}</Text>
                  <Text style={styles.featureDescription} numberOfLines={3}>{feature.description}</Text>
                </View>
                <View style={styles.badgeSlot}>
                  {showUnavailable ? (
                    <View style={[styles.badge, styles.unavailableBadge]}>
                      <CircleAlert size={11} color={colors.textMuted} />
                      <Text style={[styles.badgeText, styles.unavailableText]}>UNAVAILABLE</Text>
                    </View>
                  ) : showPremium ? (
                    <View style={styles.badge}>
                      <LockKeyhole size={11} color={colors.primary} />
                      <Text style={styles.badgeText}>PREMIUM</Text>
                    </View>
                  ) : null}
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

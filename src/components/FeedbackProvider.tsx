import { SairaText as Text } from "./SairaText";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { Check, Info, TriangleAlert, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layers, radius, spacing, typography } from "../theme";

export type FeedbackVariant = "success" | "error" | "warning" | "info";
export type MessageOptions = {
  title: string;
  message?: string;
  variant?: FeedbackVariant;
};
export type ConfirmOptions = MessageOptions & {
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  dismissOnBackdrop?: boolean;
  onConfirm?: () => void | Promise<void>;
};
type FeedbackContextValue = {
  showMessage: (options: MessageOptions) => void;
  showConfirm: (options: ConfirmOptions) => void;
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    warning: (message: string) => void;
    info: (message: string) => void;
  };
};
type ToastItem = { id: number; message: string; variant: FeedbackVariant };
type DialogItem = ConfirmOptions & { mode: "message" | "confirm" };

const FeedbackContext = createContext<FeedbackContextValue | null>(null);
const variantColor: Record<FeedbackVariant, string> = {
  success: colors.success,
  error: colors.expense,
  warning: colors.warning,
  info: colors.info,
};
const variantIcon = {
  success: Check,
  error: TriangleAlert,
  warning: TriangleAlert,
  info: Info,
};

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogItem | null>(null);
  const [toastItem, setToastItem] = useState<ToastItem | null>(null);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);
  const showMessage = useCallback(
    (options: MessageOptions) => setDialog({ ...options, mode: "message" }),
    [],
  );
  const showConfirm = useCallback(
    (options: ConfirmOptions) => setDialog({ ...options, mode: "confirm" }),
    [],
  );
  const pushToast = useCallback(
    (message: string, variant: FeedbackVariant) =>
      setToastItem({ id: Date.now(), message, variant }),
    [],
  );

  useEffect(() => {
    if (!toastItem) return;
    const timeout = setTimeout(() => setToastItem(null), 3200);
    return () => clearTimeout(timeout);
  }, [toastItem]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (
      Platform.OS !== "web" ||
      !dialog ||
      typeof window === "undefined" ||
      typeof window.addEventListener !== "function"
    )
      return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && dialog.dismissOnBackdrop !== false)
        setDialog(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialog]);

  const value = useMemo<FeedbackContextValue>(
    () => ({
      showMessage,
      showConfirm,
      toast: {
        success: (message) => pushToast(message, "success"),
        error: (message) => pushToast(message, "error"),
        warning: (message) => pushToast(message, "warning"),
        info: (message) => pushToast(message, "info"),
      },
    }),
    [pushToast, showConfirm, showMessage],
  );

  const closeDialog = () => {
    if (!busy) setDialog(null);
  };
  const confirm = async () => {
    if (!dialog || busy) return;
    setBusy(true);
    try {
      await dialog.onConfirm?.();
      if (mounted.current) setDialog(null);
    } catch {
      if (mounted.current)
        pushToast(
          "That action couldn’t be completed. Please try again.",
          "error",
        );
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {toastItem ? (
        <ToastBanner item={toastItem} onDismiss={() => setToastItem(null)} />
      ) : null}
      <Modal
        visible={!!dialog}
        transparent
        animationType="fade"
        onRequestClose={closeDialog}
        statusBarTranslucent
      >
        {dialog ? (
          <View style={styles.overlay}>
            <Pressable
              accessibilityLabel="Dismiss dialog"
              style={StyleSheet.absoluteFill}
              onPress={
                dialog.dismissOnBackdrop === false ? undefined : closeDialog
              }
            />
            <View
              accessibilityRole="alert"
              accessibilityViewIsModal
              style={styles.dialog}
            >
              <View
                style={[
                  styles.dialogIcon,
                  {
                    backgroundColor: `${variantColor[dialog.variant ?? "info"]}22`,
                  },
                ]}
              >
                {(() => {
                  const Icon = variantIcon[dialog.variant ?? "info"];
                  return (
                    <Icon
                      color={variantColor[dialog.variant ?? "info"]}
                      size={22}
                    />
                  );
                })()}
              </View>
              <Text accessibilityRole="header" style={styles.title}>
                {dialog.title}
              </Text>
              {dialog.message ? (
                <Text style={styles.message}>{dialog.message}</Text>
              ) : null}
              <View style={styles.actions}>
                {dialog.mode === "confirm" ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={closeDialog}
                    style={styles.cancelButton}
                  >
                    <Text style={styles.cancelText}>
                      {dialog.cancelText ?? "Cancel"}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy, busy }}
                  onPress={dialog.mode === "confirm" ? confirm : closeDialog}
                  style={[
                    styles.confirmButton,
                    dialog.destructive && styles.dangerButton,
                    busy && styles.disabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.confirmText,
                      dialog.destructive && styles.dangerText,
                    ]}
                  >
                    {busy
                      ? "Please wait…"
                      : dialog.mode === "confirm"
                        ? (dialog.confirmText ?? "Confirm")
                        : "Got it"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}
      </Modal>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const value = useContext(FeedbackContext);
  if (!value)
    throw new Error("useFeedback must be used inside FeedbackProvider");
  return value;
}

function ToastBanner({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: () => void;
}) {
  const insets = useSafeAreaInsets();
  const Icon = variantIcon[item.variant];
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.toast,
        {
          top: insets.top + spacing.md,
          borderLeftColor: variantColor[item.variant],
        },
      ]}
    >
      <Icon size={20} color={variantColor[item.variant]} />
      <Text style={styles.toastText}>{item.message}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification"
        onPress={onDismiss}
        hitSlop={10}
      >
        <X size={18} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  dialog: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: colors.modal,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    elevation: 12,
  },
  dialogIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: colors.text, ...typography.title, fontSize: 20 },
  message: { color: colors.textSecondary, ...typography.body, lineHeight: 21 },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  cancelButton: {
    minHeight: 48,
    minWidth: 88,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  cancelText: { color: colors.textSecondary, ...typography.bodyMedium },
  confirmButton: {
    minHeight: 48,
    minWidth: 104,
    borderRadius: radius.button,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  confirmText: { color: colors.onPrimary, ...typography.bodyMedium },
  dangerButton: { backgroundColor: colors.expense },
  dangerText: { color: colors.text },
  disabled: { opacity: 0.6 },
  toast: {
    position: "absolute",
    top: 58,
    left: spacing.lg,
    right: spacing.lg,
    zIndex: layers.toast,
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.cardElevated,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: radius.md,
    elevation: 10,
  },
  toastText: { color: colors.text, ...typography.body, flex: 1 },
});
